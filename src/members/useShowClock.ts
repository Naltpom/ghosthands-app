import { useCallback } from 'react'
import { useFrameCallback, useReducedMotion, useSharedValue, type FrameInfo } from 'react-native-reanimated'
import { STILL } from './show'

/** Heure du spectacle, en secondes, lancée par `start` ; arrêtée sur l'image finale si le téléphone demande moins
 * d'animations. */
export function useShowClock() {
  const still = useReducedMotion()
  const t = useSharedValue(still ? STILL : 0)
  // Une fonction recréée à chaque rendu remettrait l'horloge à zéro.
  const tick = useCallback(({ timeSinceFirstFrame }: FrameInfo) => {
    'worklet'
    t.value = timeSinceFirstFrame / 1000
  }, [t])
  const frame = useFrameCallback(tick, false)
  const start = useCallback(() => { if (!still) frame.setActive(true) }, [still, frame])
  return { t, start }
}
