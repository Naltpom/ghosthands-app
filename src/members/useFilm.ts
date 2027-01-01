import { AlphaType, ColorType, Skia, type SkImage, type Video } from '@shopify/react-native-skia'
import { Asset } from 'expo-asset'
import { createAudioPlayer } from 'expo-audio'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Platform } from 'react-native'
import { useFrameCallback, useSharedValue, type FrameInfo, type SharedValue } from 'react-native-reanimated'
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets'
import { reportError } from '../telemetry'
import { END, FPS, frameOf, MARK, STILL } from './show'

const FILM = require('../../assets/joined/film.mp4')
const SOUND = require('../../assets/joined/sound.m4a')
/** Sans image au bout de ce délai, l'annonce s'affiche sur l'image fixe. */
const PATIENCE = 5000
/** Retard toléré du film, en secondes, avant d'afficher le numéro et le bouton sans l'attendre. */
const LATE = 2
const ANDROID = Platform.OS === 'android'
/** Images d'avance décodées au plus par affichage, pour rattraper un retard. */
const CATCH_UP = 2
const MARK_INFO = { width: MARK.cell * MARK.bits, height: 1, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Opaque }

/** Où en est la lecture sur Android, pour savoir pourquoi un film ne démarre pas. */
interface Trace { calls: number; raw: number; copied: number; mark: number | null }

const close = (video: Video | null) => {
  'worklet'
  video?.dispose()
}

/** Image suivante sur Android : son lecteur décode à chaque appel, sans tenir compte de l'heure, et réutilise la mémoire
 * de l'image rendue ; on l'appelle jusqu'à l'image due et on la copie. */
const pull = (video: Video, shown: number, due: number, trace: SharedValue<Trace>): { image: SkImage; at: number } | null => {
  'worklet'
  let found = null
  for (let i = 0; i < CATCH_UP && (found?.at ?? shown) < due; i++) {
    const raw = video.nextImage()
    const image = raw?.makeNonTextureImage()
    raw?.dispose()
    const mark = image?.readPixels(0, MARK.row, MARK_INFO)
    const at = mark ? frameOf(mark) : -1
    if (shown < 0) {
      const { calls, raw: raws, copied } = trace.value
      trace.value = { calls: calls + 1, raw: raws + (raw ? 1 : 0), copied: copied + (image ? 1 : 0), mark: mark ? at : null }
    }
    if (!image || at <= (found?.at ?? shown)) {
      image?.dispose()
      break
    }
    found?.image.dispose()
    found = { image, at }
  }
  return found
}

/** Lit le film de l'annonce et son son, sauf si `calm` : image en cours, heure en secondes ; `still` : montrer l'image fixe
 * à la place, `why` : ce qui a empêché le film. */
export function useFilm(calm: boolean) {
  const [video, setVideo] = useState<Video | null>(null)
  const [why, setWhy] = useState<string | null>(null)
  const still = calm || why !== null
  const [sound] = useState(() => calm ? null : createAudioPlayer(SOUND))
  const image = useSharedValue<SkImage | null>(null)
  const time = useSharedValue(calm ? STILL : 0)
  const shown = useSharedValue(-1)
  const origin = useSharedValue(-1)
  const lost = useSharedValue(false)
  const trace = useSharedValue<Trace>({ calls: 0, raw: 0, copied: 0, mark: null })

  const began = useRef(false)

  const begin = useCallback(() => { began.current = true; sound?.play() }, [sound])
  const giveUp = useCallback((reason: string) => { reportError(new Error(`joined film: ${reason}`)); setWhy(reason) }, [])
  // Le plugin des worklets ne transforme pas seul une fonction passée par `useCallback`.
  useFrameCallback(useCallback(({ timestamp }: FrameInfo) => {
    'worklet'
    if (still || !video || lost.value) return
    try {
      const clock = origin.value < 0 ? 0 : (timestamp - origin.value) / 1000
      if (clock < END) {
        const next = ANDROID ? pull(video, shown.value, Math.floor(clock * FPS), trace) : { image: video.nextImage(), at: video.currentTime() / 1000 * FPS }
        if (next?.image) {
          image.value?.dispose()
          image.value = next.image
          if (shown.value < 0) {
            origin.value = timestamp
            scheduleOnRN(begin)
          }
          shown.value = next.at
        }
      }
      // Tant que la caméra bouge, le numéro suit l'image affichée ; ensuite, ou si le film traîne, l'horloge.
      time.value = shown.value < STILL * FPS && clock < STILL + LATE ? Math.max(0, shown.value / FPS) : Math.max(time.value, clock)
    } catch (e) {
      // Une erreur qui sort d'ici arrête toute l'app.
      lost.value = true
      scheduleOnRN(giveUp, String(e))
    }
  }, [video, still, begin, giveUp, image, time, shown, origin, lost, trace]))

  // Après `useFrameCallback` : au démontage, plus aucune image n'est demandée quand la vidéo est fermée.
  useEffect(() => {
    if (!sound) return
    let gone = false
    let opened: Video | null = null
    let step = 'asset'
    Asset.fromModule(FILM).downloadAsync().then(async file => {
      step = 'open'
      const film = await Skia.Video(file.localUri ?? file.uri)
      if (gone) return scheduleOnUI(close, film)
      opened = film
      film.setVolume(0)
      film.play()
      setVideo(film)
      step = 'play'
    }).catch(e => { if (!gone) giveUp(`${step}: ${e}`) })
    const timer = setTimeout(() => { if (!began.current) giveUp(`late at ${step} ${JSON.stringify(trace.value)}`) }, PATIENCE)
    return () => {
      gone = true
      clearTimeout(timer)
      sound.remove()
      scheduleOnUI(close, opened)
    }
  }, [sound, giveUp, trace])

  useEffect(() => {
    if (!still) return
    image.value = null
    time.value = STILL
  }, [still, image, time])

  return { image, time, still, why }
}
