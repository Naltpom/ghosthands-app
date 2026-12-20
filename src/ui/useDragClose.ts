import { useEffect, useRef } from 'react'
import { Dimensions } from 'react-native'
import { usePanGesture } from 'react-native-gesture-handler'
import { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'

export const GRAB_H = 48
export const SPRING = { damping: 28, stiffness: 280, overshootClamping: true }
const CLOSE_MS = 180

/** Feuille qui monte à l'ouverture et se ferme quand on la tire vers le bas (plus d'un quart de sa hauteur, ou un geste
 * rapide), ou, depuis la liste qu'elle contient, une fois la liste revenue en haut (`body`, `scrollY`). `close` joue la même sortie, puis appelle `onClosed`. Avec `held`, elle revient en place et appelle
 * `onClosed`, qui demande confirmation. */
export function useDragClose(onClosed: () => void, held = false) {
  const closed = useRef(onClosed)
  closed.current = onClosed
  const y = useSharedValue(Dimensions.get('window').height)
  const height = useSharedValue(Dimensions.get('window').height)
  const startY = useSharedValue(0)
  const hold = useSharedValue(held)
  const scrollY = useSharedValue(0)
  const base = useSharedValue(0)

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

  const release = (velocity: number) => {
    'worklet'
    if (velocity > 800 || y.value > height.value * 0.25) dismiss()
    else y.value = withSpring(0, SPRING)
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
      release(e.velocityY)
    },
  })

  const body = usePanGesture({
    activeOffsetY: 10,
    failOffsetX: [-14, 14],
    onBegin: () => {
      'worklet'
      base.value = 0
    },
    onUpdate: e => {
      'worklet'
      if (scrollY.value > 0 && y.value === 0) base.value = e.translationY
      else y.value = Math.max(0, e.translationY - base.value)
    },
    onDeactivate: e => {
      'worklet'
      if (y.value > 0) release(e.velocityY)
    },
  })

  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }))
  const backdrop = useAnimatedStyle(() => ({ opacity: height.value > 0 ? 1 - Math.min(1, y.value / height.value) : 1 }))

  return { pan, body, scrollY, panel, backdrop, close: dismiss, onLayout: (h: number) => { height.value = h } }
}
