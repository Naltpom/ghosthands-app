import { Canvas, createPicture, Picture } from '@shopify/react-native-skia'
import { memo } from 'react'
import { useDerivedValue, type SharedValue } from 'react-native-reanimated'
import { useDrawFailure, useGameNow, useTapArrays, type StageProps } from '../useStage'
import { drawSlide, type SlideArt } from './draw'

/** Scène de la glissade ; `cheer` : heure du dernier palier de série, qui lance un feu d'artifice. */
export const SlideStage = memo(function SlideStage({ taps, marks, presses, clock, width, height, art, cheer }: StageProps & {
  art: SlideArt; cheer: SharedValue<number>
}) {
  const { times, lanes, lengths, maxD } = useTapArrays(taps)
  const now = useGameNow(clock)
  const fail = useDrawFailure('slide')
  const picture = useDerivedValue(() => {
    'worklet'
    return createPicture(canvas => {
      try {
        drawSlide(canvas, {
          now: now.value, ts: times.value, ls: lanes.value, ms: marks.value, ds: lengths.value, maxD: maxD.value,
          pressed: presses.value, cheer: cheer.value, width, height,
        }, art)
      } catch (e) {
        fail(e)
      }
    }, { width, height })
  }, [now, width, height, art])

  return (
    <Canvas style={{ width, height }} pointerEvents="none">
      <Picture picture={picture} />
    </Canvas>
  )
})
