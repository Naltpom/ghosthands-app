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
  span: number
  width: number
  height: number
}

export function GameStage({ taps, marks, presses, clock, span, width, height }: Props) {
  const times = useSharedValue<number[]>([])
  const lanes = useSharedValue<number[]>([])
  const now = useSongNow(clock)
  useEffect(() => {
    times.value = taps.map(t => t.t)
    lanes.value = taps.map(t => t.lane)
  }, [taps, times, lanes])

  const picture = useDerivedValue(() => {
    'worklet'
    return createPicture(canvas => drawGame(canvas, {
      now: now.value, ts: times.value, ls: lanes.value, ms: marks.value, pressed: presses.value, span, width, height,
    }), { width, height })
  })

  return (
    <Canvas style={{ width, height }} pointerEvents="none">
      <Picture picture={picture} />
    </Canvas>
  )
}
