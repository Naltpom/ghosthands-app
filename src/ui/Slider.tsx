import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { stepAt } from '../lib/practice'
import { colors } from './theme'

interface Props {
  label: string
  value: number
  min: number
  max: number
  step: number
  /** Repère sur la barre. */
  mark?: number
  /** Appelé au lâcher du doigt (et aux actions d'accessibilité). */
  onChange: (value: number) => void
  /** Valeur pendant le glissement. */
  onPreview?: (value: number) => void
}

const THUMB = 22

/** Barre d'un réglage en pour cent, à faire glisser ou à toucher. */
export function Slider({ label, value, min, max, step, mark, onChange, onPreview }: Props) {
  const fractionOf = (v: number) => {
    'worklet'
    return (v - min) / (max - min)
  }
  const width = useSharedValue(0)
  const pos = useSharedValue(value)
  const dragging = useSharedValue(false)
  const [shown, setShown] = useState(value)

  useEffect(() => {
    if (!dragging.value) pos.value = value
    setShown(value)
  }, [value, pos, dragging])

  const preview = (p: number) => {
    setShown(p)
    onPreview?.(p)
  }

  const fromX = (x: number) => {
    'worklet'
    return stepAt(width.value > 0 ? x / width.value : 0, min, max, step)
  }

  const pan = usePanGesture({
    activeOffsetX: [-4, 4],
    failOffsetY: [-10, 10],
    hitSlop: { vertical: 12 },
    onActivate: ev => {
      'worklet'
      dragging.value = true
      pos.value = fromX(ev.x)
      scheduleOnRN(preview, pos.value)
    },
    onUpdate: ev => {
      'worklet'
      const next = fromX(ev.x)
      if (next !== pos.value) {
        pos.value = next
        scheduleOnRN(preview, next)
      }
    },
    onFinalize: () => {
      'worklet'
      if (!dragging.value) return
      dragging.value = false
      scheduleOnRN(onChange, pos.value)
    },
  })

  const tap = useTapGesture({
    hitSlop: { vertical: 12 },
    onActivate: ev => {
      'worklet'
      pos.value = fromX(ev.x)
      scheduleOnRN(onChange, pos.value)
    },
  })
  const gesture = useCompetingGestures(pan, tap)

  const fill = useAnimatedStyle(() => ({ width: fractionOf(pos.value) * width.value }))
  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: fractionOf(pos.value) * width.value - THUMB / 2 }, { scale: dragging.value ? 1.25 : 1 }],
  }))

  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.hit} onLayout={e => { width.value = e.nativeEvent.layout.width }}
        accessible accessibilityRole="adjustable" accessibilityLabel={label}
        accessibilityValue={{ min, max, now: shown, text: `${shown}%` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={e => onChange(Math.min(max, Math.max(min, shown + (e.nativeEvent.actionName === 'increment' ? step : -step))))}>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, fill]} />
        </View>
        {mark !== undefined && <View style={[styles.mark, { left: `${fractionOf(mark) * 100}%` }]} />}
        <Animated.View style={[styles.thumb, thumb]} />
      </View>
    </GestureDetector>
  )
}

const styles = StyleSheet.create({
  hit: { height: 36, justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: colors.accent },
  mark: { position: 'absolute', width: 2, height: 14, marginLeft: -1, borderRadius: 1, backgroundColor: colors.mute },
  thumb: { position: 'absolute', left: 0, width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: colors.strong },
})
