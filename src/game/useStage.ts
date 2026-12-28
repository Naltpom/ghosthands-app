import { useEffect } from 'react'
import { useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import type { Clock } from '../instruments/common/useSongNow'
import { reportError } from '../telemetry'
import type { Tap } from './model'

/** Ce que reçoit une scène du jeu, quel que soit son dessin. */
export interface StageProps {
  taps: Tap[]
  marks: SharedValue<number[]>
  presses: SharedValue<number[]>
  /** Dernière correspondance horloge murale -> morceau, recalée sur l'audio pendant la partie. */
  clock: SharedValue<Clock>
  width: number
  height: number
}

/** Part de l'écart rattrapée à chaque image : un recalage glisse au lieu de faire sauter les tuiles. */
const SLEW = 0.12
const SNAP = 0.25

export function useGameNow(clock: SharedValue<Clock>): SharedValue<number> {
  const now = useSharedValue(0)
  useFrameCallback(frame => {
    'worklet'
    const c = clock.value
    const target = c.song + ((Date.now() - c.wallMs) / 1000) * c.rate
    const guess = now.value + ((frame.timeSincePreviousFrame ?? 0) / 1000) * c.rate
    now.value = c.rate === 0 || Math.abs(target - guess) > SNAP ? target : guess + (target - guess) * SLEW
  })
  return now
}

export function useTapArrays(taps: Tap[]) {
  const times = useSharedValue<number[]>([])
  const lanes = useSharedValue<number[]>([])
  const lengths = useSharedValue<number[]>([])
  const maxD = useSharedValue(0)
  useEffect(() => {
    times.value = taps.map(t => t.t)
    lanes.value = taps.map(t => t.lane)
    lengths.value = taps.map(t => t.d)
    maxD.value = taps.reduce((m, t) => Math.max(m, t.d), 0)
  }, [taps, times, lanes, lengths, maxD])
  return { times, lanes, lengths, maxD }
}

/** Une erreur de dessin laisse l'écran vide sans planter : on la remonte une fois pour la voir dans Santé. */
export function useDrawFailure(name: string): (e: unknown) => void {
  const failed = useSharedValue(false)
  return (e: unknown) => {
    'worklet'
    if (failed.value) return
    failed.value = true
    scheduleOnRN(reportError, `${name} draw: ${String(e)}`)
  }
}
