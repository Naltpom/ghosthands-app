import { useEffect, useRef } from 'react'
import { Dimensions } from 'react-native'
import { usePanGesture } from 'react-native-gesture-handler'
import { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'

export const GRAB_H = 48
export const SPRING = { damping: 28, stiffness: 280, overshootClamping: true }
const CLOSE_MS = 180

/** Feuille qui monte à l'ouverture et se ferme quand on la tire vers le bas (plus d'un quart de sa hauteur, ou un geste
 * rapide). `close` joue la même sortie, puis appelle `onClosed`. Avec `held`, elle revient en place et appelle
 * `onClosed`, qui demande confirmation. */
export function useDragClose(onClosed: () => void, held = false) {
  const closed = useRef(onClosed)
  closed.current = onClosed
  const y = useSharedValue(Dimensions.get('window').height)
  const height = useSharedValue(Dimensions.get('window').height)
  const startY = useSharedValue(0)
  const hold = useSharedValue(held)

  useEffect(() => { y.value = withSpring(0, SPRING) }, [])
  useEffect(() => { hold.value = held }, [held])

  const done = () => closed.current()
  const dismiss = () => {
    'worklet'
    if (hold.value) {
      y.value = withSpring(0, SPRING)
      scheduleOnRN(done)
      return
    }
    y.value = withTiming(height.value, { duration: CLOSE_MS }, end => { if (end) scheduleOnRN(done) })
  }

  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    failOffsetX: [-14, 14],
    onBegin: () => {
      'worklet'
      startY.value = y.value
    },
    onUpdate: e => {
      'worklet'
      y.value = Math.max(0, startY.value + e.translationY)
    },
    onDeactivate: e => {
      'worklet'
      if (e.velocityY > 800 || y.value > height.value * 0.25) dismiss()
      else y.value = withSpring(0, SPRING)
    },
  })

  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }))
  const backdrop = useAnimatedStyle(() => ({ opacity: height.value > 0 ? 1 - Math.min(1, y.value / height.value) : 1 }))

  return { pan, panel, backdrop, close: dismiss, onLayout: (h: number) => { height.value = h } }
}
