import { Canvas, createPicture, matchFont, Picture } from '@shopify/react-native-skia'
import { useEffect, useMemo } from 'react'
import { View } from 'react-native'
import { useDerivedValue, useSharedValue } from 'react-native-reanimated'
import type { VisualStyle } from '../../lib/prefs'
import { usePalette } from '../../ui/palette'
import type { Note } from '../common/notes'
import { stageBox } from '../common/stage'
import { useSongNow, type Clock, type Hold } from '../common/useSongNow'
import { drawPiano } from './draw'
import { handId, handIndex, MAX_HANDS } from './model'

interface Props {
  notes: Note[]
  camera: [number, number, number][]
  beats: number[]
  beatsPerBar: number
  clock: Clock
  hold?: Hold
  active: string[]
  viewRate: number
  width: number
  height: number
  look: VisualStyle
  /** Opacité du fond des couloirs : moins de 1 laisse voir le fond du morceau. */
  alpha?: number
}

export function PianoStage({ notes, camera, beats, beatsPerBar, clock, hold, active, viewRate, width, height, look, alpha = 1 }: Props) {
  const now = useSongNow(clock, hold)
  const font = useMemo(() => matchFont({ fontFamily: 'sans-serif', fontSize: 11, fontWeight: 'bold' }), [])
  const track = useSharedValue({ ts: [] as number[], ds: [] as number[], pitches: [] as number[], parts: [] as number[], fingers: [] as number[], maxD: 1 })
  const cam = useSharedValue({ camT: [] as number[], camLo: [] as number[], camHi: [] as number[] })
  const grid = useSharedValue({ beats, beatsPerBar })
  const mask = useSharedValue<boolean[]>(Array.from({ length: MAX_HANDS }, () => true))
  const rate = useSharedValue(viewRate)

  useEffect(() => {
    const shown = notes.filter(n => !n.backing)
    track.value = {
      ts: shown.map(n => n.t), ds: shown.map(n => n.d), pitches: shown.map(n => n.pitch),
      parts: shown.map(n => handIndex(n.part)), fingers: shown.map(n => n.place[0] ?? 0),
      maxD: Math.min(12, shown.reduce((m, n) => Math.max(m, n.d), 0.1)),
    }
  }, [notes, track])
  useEffect(() => { cam.value = { camT: camera.map(c => c[0]), camLo: camera.map(c => c[1]), camHi: camera.map(c => c[2]) } }, [camera, cam])
  useEffect(() => { grid.value = { beats, beatsPerBar } }, [beats, beatsPerBar, grid])
  useEffect(() => { mask.value = Array.from({ length: MAX_HANDS }, (_, i) => active.includes(handId(i))) }, [active, mask])
  useEffect(() => { rate.value = viewRate }, [viewRate, rate])

  const real = look === 1
  const { hands } = usePalette()
  const picture = useDerivedValue(() => {
    'worklet'
    return createPicture(canvas => drawPiano(canvas, {
      ...track.value, ...cam.value, ...grid.value, now: now.value, viewRate: rate.value, active: mask.value, width, height, real, alpha, colors: hands,
    }, font), { width, height })
  })

  return (
    <View style={[stageBox(alpha), { width, height }]}>
      <Canvas style={{ width, height }}>
        <Picture picture={picture} />
      </Canvas>
    </View>
  )
}
