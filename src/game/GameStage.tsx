import { Canvas, createPicture, Picture } from '@shopify/react-native-skia'
import { useEffect } from 'react'
import { useDerivedValue, useSharedValue, type SharedValue } from 'react-native-reanimated'
import { useSongNow, type Clock } from '../instruments/common/useSongNow'
import { drawGame } from './draw'
import type { Tap } from './model'

interface Props {
  taps: Tap[]
  marks: SharedValue<number[]>
  presses: SharedValue<number[]>
  clock: Clock
  /** Position imposée (speedrun : index de la tuile à toucher) à la place de l'heure du morceau. */
  at?: SharedValue<number>
  span: number
  width: number
  height: number
}

export function GameStage({ taps, marks, presses, clock, at, span, width, height }: Props) {
  const times = useSharedValue<number[]>([])
  const lanes = useSharedValue<number[]>([])
  const lengths = useSharedValue<number[]>([])
  const maxD = useSharedValue(0)
  const songNow = useSongNow(clock)
  const now = at ?? songNow
  useEffect(() => {
    times.value = taps.map(t => t.t)
    lanes.value = taps.map(t => t.lane)
    lengths.value = taps.map(t => t.d)
    maxD.value = taps.reduce((m, t) => Math.max(m, t.d), 0)
  }, [taps, times, lanes, lengths, maxD])

  const picture = useDerivedValue(() => {
    'worklet'
    return createPicture(canvas => drawGame(canvas, {
      now: now.value, ts: times.value, ls: lanes.value, ms: marks.value, ds: lengths.value, maxD: maxD.value, pressed: presses.value, span, width, height,
    }), { width, height })
  })

  return (
    <Canvas style={{ width, height }} pointerEvents="none">
      <Picture picture={picture} />
    </Canvas>
  )
}
