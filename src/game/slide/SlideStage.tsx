import { Canvas, createPicture, Picture } from '@shopify/react-native-skia'
import { memo } from 'react'
import { useDerivedValue, type SharedValue } from 'react-native-reanimated'
import { useDrawFailure, useGameNow, useTapArrays, type StageProps } from '../useStage'
import { drawSlide, type SlideArt } from './draw'
import type { LaneCount } from './track'

/** Scène de la glisse ; `cheer` : heure du dernier palier de série, qui lance un feu d'artifice. Au speedrun, `at` est la
 * position de la luge, qui n'avance qu'au toucher, et `struck` l'heure du dernier palet touché. */
export const SlideStage = memo(function SlideStage({ taps, marks, presses, clock, width, height, art, cheer, at, struck, count }: StageProps & {
  art: SlideArt; count: LaneCount; cheer: SharedValue<number>; at?: SharedValue<number>; struck: SharedValue<number>
}) {
  const { times, lanes, lengths, maxD } = useTapArrays(taps)
  const time = useGameNow(clock)
  const now = at ?? time
  const fail = useDrawFailure('slide')
  const picture = useDerivedValue(() => {
    'worklet'
    return createPicture(canvas => {
      try {
        drawSlide(canvas, {
          now: now.value, time: time.value, struck: at ? struck.value : null, ts: times.value, ls: lanes.value, ms: marks.value, ds: lengths.value, maxD: maxD.value,
          pressed: presses.value, cheer: cheer.value, lanes: count, width, height,
        }, art)
      } catch (e) {
        fail(e)
      }
    }, { width, height })
  }, [now, time, width, height, art, count])

  return (
    <Canvas style={{ width, height }} pointerEvents="none">
      <Picture picture={picture} />
    </Canvas>
  )
})
