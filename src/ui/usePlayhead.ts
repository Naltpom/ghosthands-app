import { useEffect } from 'react'
import { useFrameCallback, useSharedValue } from 'react-native-reanimated'
import type { Hold } from '../instruments/common/useSongNow'
import type { Clock } from './Highway'

/** Position de lecture entre `start` et `end`, suivie sur le fil de l'interface. Tant que `dragging` est vrai, c'est le doigt
 * qui écrit `pos` ; `drop` la rend à l'horloge là où il l'a laissée. */
export function usePlayhead(clock: Clock, hold: Hold | undefined, start: number, end: number) {
  const wall = useSharedValue(clock.wallMs)
  const song = useSharedValue(clock.song)
  const rate = useSharedValue(clock.rate)
  const pos = useSharedValue(clock.song)
  const dragging = useSharedValue(false)
  const bounds = useSharedValue([start, end])

  useEffect(() => {
    wall.value = clock.wallMs
    song.value = clock.song
    rate.value = clock.rate
  }, [clock, wall, song, rate])
  useEffect(() => { bounds.value = [start, end] }, [start, end, bounds])

  useFrameCallback(() => {
    'worklet'
    if (dragging.value) return
    const at = hold && hold.value >= 0 ? hold.value : song.value + ((Date.now() - wall.value) / 1000) * rate.value
    pos.value = Math.min(bounds.value[1], Math.max(bounds.value[0], at))
  })

  const drop = () => {
    'worklet'
    dragging.value = false
    song.value = pos.value
    wall.value = Date.now()
  }
  return { pos, dragging, drop }
}
