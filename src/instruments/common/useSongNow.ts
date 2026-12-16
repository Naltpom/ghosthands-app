import { useEffect } from 'react'
import { useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated'

export interface Clock { wallMs: number; song: number; rate: number }

/** Position tenue au doigt pendant qu'on fait défiler la partition ; négative quand personne ne la tient. */
export type Hold = SharedValue<number>

/** Heure du morceau recalculée à chaque image sur le fil de l'interface, d'après la dernière correspondance du lecteur. */
export function useSongNow(clock: Clock, hold?: Hold): SharedValue<number> {
  const wall = useSharedValue(clock.wallMs)
  const song = useSharedValue(clock.song)
  const rate = useSharedValue(clock.rate)
  const now = useSharedValue(clock.song)
  useEffect(() => {
    wall.value = clock.wallMs
    song.value = clock.song
    rate.value = clock.rate
    now.value = clock.song
  }, [clock, wall, song, rate, now])
  useFrameCallback(() => {
    'worklet'
    now.value = hold && hold.value >= 0 ? hold.value : song.value + ((Date.now() - wall.value) / 1000) * rate.value
  })
  return now
}

