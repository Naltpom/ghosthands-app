import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { MAX_PCT, MIN_PCT, PCT_STEP, pctAt } from '../lib/practice'
import { useT } from '../lib/usePrefs'
import { colors } from './theme'

interface Props {
  pct: number
  /** Appelé au lâcher du doigt (et aux actions d'accessibilité) : relancer le son à chaque pas couperait la lecture. */
  onChange: (pct: number) => void
  /** Pourcentage affiché pendant le glissement. */
  onPreview?: (pct: number) => void
}

const THUMB = 22
const span = MAX_PCT - MIN_PCT
function fractionOf(pct: number): number {
  'worklet'
  return (pct - MIN_PCT) / span
}

/** Barre du tempo, de MIN_PCT à MAX_PCT du tempo d'origine, avec un repère à 100 %. */
export function TempoBar({ pct, onChange, onPreview }: Props) {
  const { t } = useT()
  const width = useSharedValue(0)
  const pos = useSharedValue(pct)
  const dragging = useSharedValue(false)
  const [shown, setShown] = useState(pct)

  useEffect(() => {
    if (!dragging.value) pos.value = pct
    setShown(pct)
  }, [pct, pos, dragging])

  const preview = (p: number) => {
    setShown(p)
    onPreview?.(p)
  }

  const fromX = (x: number) => {
    'worklet'
    return pctAt(width.value > 0 ? x / width.value : 0)
  }

  const pan = usePanGesture({
    minDistance: 0,
    hitSlop: { vertical: 12 },
    onBegin: ev => {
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

  const fill = useAnimatedStyle(() => ({ width: fractionOf(pos.value) * width.value }))
  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: fractionOf(pos.value) * width.value - THUMB / 2 }, { scale: dragging.value ? 1.25 : 1 }],
  }))

  return (
    <View style={styles.wrap}>
      <GestureDetector gesture={pan}>
        <View style={styles.hit} onLayout={e => { width.value = e.nativeEvent.layout.width }}
          accessible accessibilityRole="adjustable" accessibilityLabel={t('play.tempo')}
          accessibilityValue={{ min: MIN_PCT, max: MAX_PCT, now: shown, text: `${shown}%` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={e => onChange(Math.min(MAX_PCT, Math.max(MIN_PCT,
            shown + (e.nativeEvent.actionName === 'increment' ? PCT_STEP : -PCT_STEP))))}>
          <View style={styles.track}>
            <Animated.View style={[styles.fill, fill]} />
          </View>
          <View style={[styles.mark, { left: `${fractionOf(100) * 100}%` }]} />
          <Animated.View style={[styles.thumb, thumb]} />
        </View>
      </GestureDetector>
      <View style={styles.scale}>
        <Text style={styles.tick}>{MIN_PCT}%</Text>
        <Text style={[styles.tick, styles.center, { left: `${fractionOf(100) * 100}%` }]}>100%</Text>
        <Text style={styles.tick}>{MAX_PCT}%</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: 2 },
  hit: { height: 36, justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: colors.accent },
  mark: { position: 'absolute', width: 2, height: 14, marginLeft: -1, borderRadius: 1, backgroundColor: colors.mute },
  thumb: { position: 'absolute', left: 0, width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: colors.strong },
  scale: { flexDirection: 'row', justifyContent: 'space-between' },
  tick: { color: colors.mute, fontSize: 12, fontVariant: ['tabular-nums'] },
  center: { position: 'absolute', width: 40, marginLeft: -20, textAlign: 'center' },
})
