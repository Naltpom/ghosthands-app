import { Canvas, createPicture, Picture } from '@shopify/react-native-skia'
import { memo } from 'react'
import { useDerivedValue, type SharedValue } from 'react-native-reanimated'
import { usePalette } from '../ui/palette'
import { drawGame } from './draw'
import { useDrawFailure, useGameNow, useTapArrays, type StageProps } from './useStage'

interface Props extends StageProps {
  /** Position imposée (speedrun : index de la tuile à toucher) à la place de l'heure du morceau. */
  at?: SharedValue<number>
  span: number
  /** Opacité du fond des couloirs : moins de 1 laisse voir le fond du morceau. */
  alpha?: number
}

export const GameStage = memo(function GameStage({ taps, marks, presses, clock, at, span, width, height, alpha = 1 }: Props) {
  const { times, lanes, lengths, maxD } = useTapArrays(taps)
  const songNow = useGameNow(clock)
  const now = at ?? songNow
  const { lanes: lanesOf } = usePalette()
  const fail = useDrawFailure('game')
  const picture = useDerivedValue(() => {
    'worklet'
    return createPicture(canvas => {
      try {
        drawGame(canvas, {
          now: now.value, ts: times.value, ls: lanes.value, ms: marks.value, ds: lengths.value, maxD: maxD.value, pressed: presses.value,
          span, width, height, colors: lanesOf, alpha,
        })
      } catch (e) {
        fail(e)
      }
    }, { width, height })
  }, [now, span, width, height, lanesOf, alpha])

  return (
    <Canvas style={{ width, height }} pointerEvents="none">
      <Picture picture={picture} />
    </Canvas>
  )
})
