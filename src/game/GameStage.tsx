import { Canvas, createPicture, Picture } from '@shopify/react-native-skia'
import { memo, useEffect } from 'react'
import { useDerivedValue, useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated'
import type { Clock } from '../instruments/common/useSongNow'
import { scheduleOnRN } from 'react-native-worklets'
import { reportError } from '../telemetry'
import { usePalette } from '../ui/palette'
import { drawGame } from './draw'
import type { Tap } from './model'

interface Props {
  taps: Tap[]
  marks: SharedValue<number[]>
  presses: SharedValue<number[]>
  /** Dernière correspondance horloge murale -> morceau, recalée sur l'audio pendant la partie. */
  clock: SharedValue<Clock>
  /** Position imposée (speedrun : index de la tuile à toucher) à la place de l'heure du morceau. */
  at?: SharedValue<number>
  span: number
  width: number
  height: number
  /** Opacité du fond des couloirs : moins de 1 laisse voir le fond du morceau. */
  alpha?: number
}

/** Part de l'écart rattrapée à chaque image : un recalage glisse au lieu de faire sauter les tuiles. */
const SLEW = 0.12
const SNAP = 0.25

export const GameStage = memo(function GameStage({ taps, marks, presses, clock, at, span, width, height, alpha = 1 }: Props) {
  const times = useSharedValue<number[]>([])
  const lanes = useSharedValue<number[]>([])
  const lengths = useSharedValue<number[]>([])
  const maxD = useSharedValue(0)
  const songNow = useSharedValue(0)
  const now = at ?? songNow
  const { lanes: lanesOf } = usePalette()
  useEffect(() => {
    times.value = taps.map(t => t.t)
    lanes.value = taps.map(t => t.lane)
    lengths.value = taps.map(t => t.d)
    maxD.value = taps.reduce((m, t) => Math.max(m, t.d), 0)
  }, [taps, times, lanes, lengths, maxD])

  useFrameCallback(frame => {
    'worklet'
    const c = clock.value
    const target = c.song + ((Date.now() - c.wallMs) / 1000) * c.rate
    const guess = songNow.value + ((frame.timeSincePreviousFrame ?? 0) / 1000) * c.rate
    songNow.value = c.rate === 0 || Math.abs(target - guess) > SNAP ? target : guess + (target - guess) * SLEW
  })

  const failed = useSharedValue(false)
  const picture = useDerivedValue(() => {
    'worklet'
    return createPicture(canvas => {
      try {
        drawGame(canvas, {
          now: now.value, ts: times.value, ls: lanes.value, ms: marks.value, ds: lengths.value, maxD: maxD.value, pressed: presses.value,
          span, width, height, colors: lanesOf, alpha,
        })
      } catch (e) {
        // Une erreur de dessin laisse l'écran vide sans planter : on la remonte une fois pour la voir dans Santé.
        if (!failed.value) { failed.value = true; scheduleOnRN(reportError, `game draw: ${String(e)}`) }
      }
    }, { width, height })
  }, [now, span, width, height, lanesOf, alpha])

  return (
    <Canvas style={{ width, height }} pointerEvents="none">
      <Picture picture={picture} />
    </Canvas>
  )
})
