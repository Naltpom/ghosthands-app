import { Skia, type SkImage } from '@shopify/react-native-skia'
import { Asset } from 'expo-asset'
import { createAudioPlayer } from 'expo-audio'
import { useEffect, useState } from 'react'
import { useSharedValue, type SharedValue } from 'react-native-reanimated'
import { scheduleOnUI } from 'react-native-worklets'
import { reportError } from '../telemetry'
import { unpack } from './pack'
import { pictureAt, STILL } from './show'

const FILM = require('../../assets/joined/film.bin')
const SOUND = require('../../assets/joined/sound.m4a')
/** Sans image au bout de ce délai, l'annonce s'affiche sur l'image fixe. */
const PATIENCE = 5000

/** Décodée ici : sinon le fil de l'interface la décode en la dessinant. `slice` : Skia lit le tampon depuis son début,
 * sans regarder où commence la vue. */
function decode(bytes: Uint8Array): SkImage {
  const image = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(bytes.slice()))
  const pixels = image?.makeNonTextureImage()
  image?.dispose()
  if (!pixels) throw new Error('unreadable picture')
  return pixels
}

/** L'image montrée est libérée sur le fil qui la dessine, une fois remplacée. */
const show = (image: SharedValue<SkImage | null>, next: SkImage | null) => {
  'worklet'
  const old = image.value
  image.value = next
  old?.dispose()
}

/** Joue le film de l'annonce et son son, sauf si `calm` : image en cours, heure en secondes ; `still` : montrer l'image
 * fixe à la place, `why` : ce qui a empêché le film. Images décodées une à une d'après l'heure, celles en retard sautées :
 * le lecteur vidéo de Skia est coupé des apps Android qui acceptent une version plus vieille que la 8. */
export function useFilm(calm: boolean) {
  const [why, setWhy] = useState<string | null>(null)
  const image = useSharedValue<SkImage | null>(null)
  const time = useSharedValue(calm ? STILL : 0)

  useEffect(() => {
    if (calm) return
    const sound = createAudioPlayer(SOUND)
    let gone = false
    let start = 0
    let shown = -1
    let next = 0
    const stop = () => { gone = true; cancelAnimationFrame(next); clearTimeout(timer) }
    const giveUp = (reason: string) => {
      if (gone) return
      stop()
      reportError(new Error(`joined film: ${reason}`))
      scheduleOnUI(show, image, null)
      time.value = STILL
      setWhy(reason)
    }
    const timer = setTimeout(() => { if (!start) giveUp('late') }, PATIENCE)
    const play = (pictures: Uint8Array[]) => {
      if (gone) return
      try {
        const t = start ? (performance.now() - start) / 1000 : 0
        const due = pictureAt(t, pictures.length)
        if (due !== shown) scheduleOnUI(show, image, decode(pictures[due]))
        shown = due
        time.value = t
        if (!start) {
          start = performance.now()
          sound.play()
        }
        next = requestAnimationFrame(() => play(pictures))
      } catch (e) { giveUp(String(e)) }
    }
    Asset.fromModule(FILM).downloadAsync()
      .then(async file => play(unpack(await (await fetch(file.localUri ?? file.uri)).arrayBuffer())))
      .catch(e => giveUp(String(e)))
    return () => {
      stop()
      sound.remove()
      scheduleOnUI(show, image, null)
    }
  }, [calm, image, time])

  return { image, time, still: calm || why !== null, why }
}
