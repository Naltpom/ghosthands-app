import { useCallback } from 'react'
import { useFrameCallback, useReducedMotion, useSharedValue } from 'react-native-reanimated'
import { STILL } from './show'

/** Heure du spectacle, en secondes, lancée par `start` ; arrêtée sur l'image finale si le téléphone demande moins
 * d'animations. */
export function useShowClock() {
  const still = useReducedMotion()
  const t = useSharedValue(still ? STILL : 0)
  const frame = useFrameCallback(({ timeSinceFirstFrame }) => { t.value = timeSinceFirstFrame / 1000 }, false)
  const start = useCallback(() => { if (!still) frame.setActive(true) }, [still, frame])
  return { t, start, still }
}
