import { Canvas, createPicture, matchFont, Picture } from '@shopify/react-native-skia'
import { useEffect, useMemo } from 'react'
import { View } from 'react-native'
import { useDerivedValue, useSharedValue } from 'react-native-reanimated'
import type { PanelStyle } from '../../lib/prefs'
import type { Note } from '../common/notes'
import { stageBox } from '../common/stage'
import { useSongNow, type Clock, type Hold } from '../common/useSongNow'
import { drawNeck, drawStrings, geometry } from './draw'
import { FINGER, GESTURE, heldDurations, labelOf, ROW, STOP, type StringsSpec } from './model'

interface Props {
  spec: StringsSpec
  notes: Note[]
  /** Position de la main gauche (case sous l'index) au fil du morceau, quand la partition la donne. */
  hands?: [number, number][]
  beats: number[]
  beatsPerBar: number
  clock: Clock
  hold?: Hold
  active: string[]
  parts: string[]
  viewRate: number
  width: number
  height: number
  look: PanelStyle
  /** Violon : écrire le doigt sur les notes plutôt que leur nom. */
  fingers: boolean
  /** Opacité du fond des couloirs : moins de 1 laisse voir le fond du morceau. */
  alpha?: number
}

/** Guitare et violon : manche vu de face, cordes couchées. */
export function NeckStage({ spec, notes, hands, beats, beatsPerBar, clock, hold, active, parts, viewRate, width, height, look, fingers, alpha = 1 }: Props) {
  const now = useSongNow(clock, hold)
  const font = useMemo(() => matchFont({ fontFamily: 'sans-serif', fontSize: 11, fontWeight: 'bold' }), [])
  const real = look === 1
  const g = useMemo(() => geometry(spec, width, height), [spec, width, height])
  const neck = useMemo(() => createPicture(c => drawNeck(c, g, spec, real, width, font), { width, height }), [g, spec, real, width, height, font])
  const track = useSharedValue({ ts: [] as number[], ds: [] as number[], rows: [] as number[], stops: [] as number[], fingers: [] as number[],
    labels: [] as string[], gestures: [] as number[], parts: [] as number[], maxD: 1 })
  const hand = useSharedValue({ handT: [] as number[], handPos: [] as number[] })
  const grid = useSharedValue({ beats, beatsPerBar })
  const mask = useSharedValue<boolean[]>([])
  const rate = useSharedValue(viewRate)

  useEffect(() => {
    const shown = notes.filter(n => !n.backing && n.place.length >= 4)
    track.value = {
      ts: shown.map(n => n.t), ds: heldDurations(shown), rows: shown.map(n => n.place[ROW]), stops: shown.map(n => n.place[STOP]),
      fingers: shown.map(n => n.place[FINGER]), labels: shown.map(n => labelOf(n, spec.frets, fingers)),
      gestures: shown.map(n => n.place[GESTURE]), parts: shown.map(n => parts.indexOf(n.part)),
      maxD: Math.min(8, shown.reduce((m, n) => Math.max(m, n.d), 0.1)),
    }
  }, [notes, parts, spec.frets, fingers, track])
  useEffect(() => { hand.value = { handT: (hands ?? []).map(h => h[0]), handPos: (hands ?? []).map(h => h[1]) } }, [hands, hand])
  useEffect(() => { grid.value = { beats, beatsPerBar } }, [beats, beatsPerBar, grid])
  useEffect(() => { mask.value = parts.map(p => active.includes(p)) }, [active, parts, mask])
  useEffect(() => { rate.value = viewRate }, [viewRate, rate])

  const stringColors = spec.colors
  const picture = useDerivedValue(() => {
    'worklet'
    return createPicture(canvas => drawStrings(canvas, {
      ...track.value, ...hand.value, ...grid.value, now: now.value, viewRate: rate.value, active: mask.value, width, height, real, alpha, g,
      colors: stringColors,
    }, neck, font), { width, height })
  })

  return (
    <View style={[stageBox(alpha), { width, height }]}>
      <Canvas style={{ width, height }}>
        <Picture picture={picture} />
      </Canvas>
    </View>
  )
}
