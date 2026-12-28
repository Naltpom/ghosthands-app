import { Canvas, createPicture, matchFont, Picture, type SkImage } from '@shopify/react-native-skia'
import { useCallback, useEffect, useMemo } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { useDerivedValue, useSharedValue } from 'react-native-reanimated'
import type { Decor } from '../game/slide/decors'
import { useImages } from '../game/slide/useImages'
import { ink, worldArt } from '../game/slide/world'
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
import { useT } from '../lib/usePrefs'
import { usePalette } from '../ui/palette'
import { colors as ui } from '../ui/theme'
import { DRUM_COLORS, INSTRUMENT_SHEETS } from './art'
import { drawRide, rideArt } from './draw'
import { drumRide, pianoRide, stringRide } from './model'

interface Props {
  instrument: InstrumentKey
  decor: Decor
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
}

/** Vue parcours : l'instrument descend une piste dans le décor du morceau, les notes arrivent sur la ligne de jeu, comme
 * dans les vidéos « parcours ». */
export function RideStage({ instrument, decor, notes, hits, duration, beats, beatsPerBar, clock, hold, active, viewRate, width, height }: Props) {
  const { t } = useT()
  const palette = usePalette()
  const now = useSongNow(clock, hold)
  const fail = useDrawFailure('ride')
  const font = useMemo(() => matchFont({ fontFamily: 'sans-serif', fontSize: 16, fontWeight: 'bold' }), [])
  const sources = useMemo(() => [decor.objects, decor.back, decor.road, INSTRUMENT_SHEETS[instrument]], [decor, instrument])
  const art = useImages(sources, useCallback(([objects, back, road, sheet]: SkImage[]) => rideArt(worldArt(decor, objects, back, road), sheet), [decor]))

  const song = useMemo(() => {
    const parts = instrument === 'batterie' ? LIMBS
      : instrument === 'piano' ? Array.from({ length: MAX_HANDS }, (_, i) => handId(i)) : PITCHED[instrument].parts.map(p => p.id)
    const camera = instrument === 'piano' ? cameraTrack(notes, duration) : []
    const track = instrument === 'batterie' ? drumRide(hits) : instrument === 'piano' ? pianoRide(notes) : stringRide(notes, parts, instrument === 'guitare')
    return { ...track, beats, beatsPerBar, active: parts.map(p => active.includes(p)),
      camT: camera.map(c => c[0]), camLo: camera.map(c => c[1]), camHi: camera.map(c => c[2]) }
  }, [instrument, notes, hits, duration, beats, beatsPerBar, active])
  const track = useSharedValue(song)
  useEffect(() => { track.value = song }, [song, track])

  const look = useMemo(() => ({
    colors: { batterie: DRUM_COLORS, piano: palette.hands, guitare: palette.guitar, violon: palette.violin }[instrument].map(ink),
    names: instrument === 'batterie' ? DRUM_COLORS.map((_, i) => t(`lane.${i + 1}` as Key))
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
    <View style={[stageStyle, { width, height, backgroundColor: decor.fog }]}>
      {art
        ? <Canvas style={{ width, height }}><Picture picture={picture} /></Canvas>
        : <ActivityIndicator style={styles.wait} color={ui.strong} />}
    </View>
  )
}

const styles = StyleSheet.create({ wait: { flex: 1 } })
