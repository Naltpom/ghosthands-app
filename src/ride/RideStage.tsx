import { Canvas, createPicture, matchFont, Picture } from '@shopify/react-native-skia'
import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { useDerivedValue, useSharedValue } from 'react-native-reanimated'
import { ink } from '../game/slide/world'
import { useDrawFailure } from '../game/useStage'
import { PITCHED, type InstrumentKey } from '../instruments'
import type { Note } from '../instruments/common/notes'
import { stageStyle } from '../instruments/common/stage'
import { useSongNow, type Clock, type Hold } from '../instruments/common/useSongNow'
import { guitarSpec } from '../instruments/guitar/model'
import { cameraTrack, handId, MAX_HANDS } from '../instruments/piano/model'
import { violinSpec } from '../instruments/violin/model'
import type { Key } from '../lib/i18n'
import { LIMBS, type Hit } from '../lib/practice'
import { usePrefs, useT } from '../lib/usePrefs'
import { usePalette } from '../ui/palette'
import { colors as ui } from '../ui/theme'
import { drawRide } from './draw'
import { drumRide, pianoRide, stringRide } from './model'
import type { RideArt } from './scene'

interface Props {
  instrument: InstrumentKey
  art: RideArt | null
  notes: Note[]
  hits: Hit[]
  duration: number
  beats: number[]
  beatsPerBar: number
  clock: Clock
  hold?: Hold
  active: string[]
  viewRate: number
  width: number
  height: number
  /** Sans cadre : la vue remplit tout l'espace, comme dans le feed. */
  bare?: boolean
}

/** Vue parcours : l'instrument descend une piste dans le décor du morceau, les notes arrivent sur la ligne de jeu, comme
 * dans les vidéos « parcours ». */
export function RideStage({ instrument, art, notes, hits, duration, beats, beatsPerBar, clock, hold, active, viewRate, width, height, bare }: Props) {
  const { t } = useT()
  const palette = usePalette()
  const fingers = usePrefs().violinLabels === 'fingers'
  const now = useSongNow(clock, hold)
  const fail = useDrawFailure('ride')
  const [, redraw] = useState(0)
  // Monté pendant que le son joue déjà (images du décor arrivées en cours de lecture dans le feed), le canevas Android
  // peut rester vide jusqu'au rendu React suivant, qu'un toucher provoquait : on en provoque deux à son arrivée.
  useEffect(() => {
    if (!art) return
    const first = requestAnimationFrame(() => redraw(n => n + 1))
    const again = setTimeout(() => redraw(n => n + 1), 300)
    return () => { cancelAnimationFrame(first); clearTimeout(again) }
  }, [art])
  const font = useMemo(() => matchFont({ fontFamily: 'sans-serif', fontSize: 16, fontWeight: 'bold' }), [])

  const song = useMemo(() => {
    const parts = instrument === 'batterie' ? LIMBS
      : instrument === 'piano' ? Array.from({ length: MAX_HANDS }, (_, i) => handId(i)) : PITCHED[instrument].parts.map(p => p.id)
    const camera = instrument === 'piano' ? cameraTrack(notes, duration) : []
    const track = instrument === 'batterie' ? drumRide(hits) : instrument === 'piano' ? pianoRide(notes) : stringRide(notes, parts, instrument === 'guitare', fingers)
    return { ...track, beats, beatsPerBar, active: parts.map(p => active.includes(p)),
      camT: camera.map(c => c[0]), camLo: camera.map(c => c[1]), camHi: camera.map(c => c[2]) }
  }, [instrument, notes, hits, duration, beats, beatsPerBar, active, fingers])
  const track = useSharedValue(song)
  useEffect(() => { track.value = song }, [song, track])

  const look = useMemo(() => ({
    colors: { batterie: palette.drums, piano: palette.hands, guitare: palette.guitar, violon: palette.violin }[instrument].map(ink),
    names: instrument === 'batterie' ? palette.drums.map((_, i) => t(`lane.${i + 1}` as Key))
      : instrument === 'piano' ? [] : [...(instrument === 'guitare' ? guitarSpec : violinSpec)(notes).names].reverse(),
  }), [instrument, palette, notes, t])

  const picture = useDerivedValue(() => {
    'worklet'
    return createPicture(canvas => {
      if (!art) return
      try {
        drawRide(canvas, instrument, { ...track.value, ...look, now: now.value, viewRate, width, height }, art, font)
      } catch (e) {
        fail(e)
      }
    }, { width, height })
  }, [now, track, instrument, look, viewRate, width, height, art, font])

  return (
    <View style={[bare ? styles.bare : stageStyle, { width, height }]}>
      {art
        ? <Canvas style={{ width, height }}><Picture picture={picture} /></Canvas>
        : <ActivityIndicator style={styles.wait} color={ui.strong} />}
    </View>
  )
}

const styles = StyleSheet.create({ wait: { flex: 1 }, bare: { overflow: 'hidden', backgroundColor: ui.bg } })
