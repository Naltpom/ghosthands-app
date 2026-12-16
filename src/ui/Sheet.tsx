import { useEffect, useState, type ReactNode } from 'react'
import { BackHandler, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { scheduleOnRN } from 'react-native-worklets'
import { Icon } from './Icon'
import { colors } from './theme'
import { useT } from '../lib/usePrefs'

export const PEEK_H = 64

interface Props {
  title: string
  summary: string
  children: ReactNode
  bodyStyle?: StyleProp<ViewStyle>
}

const SPRING = { damping: 28, stiffness: 280, overshootClamping: true }

/** Panneau fixé en bas : on voit son en-tête, on le tire vers le haut (ou on le touche) pour l'ouvrir, vers le bas pour le fermer. */
export function Sheet({ title, summary, children, bodyStyle }: Props) {
  const { t } = useT()
  const insets = useSafeAreaInsets()
  const [open, setOpen] = useState(false)
  const progress = useSharedValue(0)
  const startP = useSharedValue(0)
  const travel = useSharedValue(2000)

  const snap = (to: boolean) => {
    progress.value = withSpring(to ? 1 : 0, SPRING)
    setOpen(to)
  }

  useEffect(() => {
    if (!open) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { snap(false); return true })
    return () => sub.remove()
  }, [open])

  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    failOffsetX: [-14, 14],
    onBegin: () => {
      'worklet'
      startP.value = progress.value
    },
    onUpdate: e => {
      'worklet'
      const d = travel.value > 0 ? e.translationY / travel.value : 0
      progress.value = Math.min(1, Math.max(0, startP.value - d))
    },
    onDeactivate: e => {
      'worklet'
      const to = e.velocityY < -400 ? true : e.velocityY > 400 ? false : progress.value > 0.5
      progress.value = withSpring(to ? 1 : 0, SPRING)
      scheduleOnRN(setOpen, to)
    },
  })

  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - progress.value) * travel.value }] }))
  const backdrop = useAnimatedStyle(() => ({ opacity: progress.value * 0.65 }))
  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${180 * progress.value}deg` }] }))

  return (
    <>
      <Animated.View style={[styles.backdrop, backdrop]} pointerEvents={open ? 'auto' : 'none'}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel={t('play.closeSettings')} onPress={() => snap(false)} />
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.sheet, { paddingBottom: insets.bottom + 16, paddingLeft: 20 + insets.left, paddingRight: 20 + insets.right }, panel]}
          onLayout={e => { travel.value = Math.max(0, e.nativeEvent.layout.height - PEEK_H - insets.bottom) }}>
          <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityHint={summary}
            accessibilityState={{ expanded: open }} onPress={() => snap(!open)} style={styles.head}>
            <View style={styles.handle} />
            <View style={styles.headRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.summary} numberOfLines={1}>{summary}</Text>
              </View>
              <Animated.View style={chevron}><Icon name="chevron" size={22} color={colors.mute} /></Animated.View>
            </View>
          </Pressable>
          <View style={[styles.body, bodyStyle]} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}>
            {children}
          </View>
        </Animated.View>
      </GestureDetector>
    </>
  )
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: '#02060C' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.card, borderTopLeftRadius: 24,
    borderTopRightRadius: 24, borderTopWidth: 1, borderColor: colors.line, elevation: 16 },
  head: { height: PEEK_H, justifyContent: 'center', gap: 6 },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { color: colors.strong, fontSize: 15, fontWeight: '700' },
  summary: { color: colors.mute, fontSize: 12 },
  body: { gap: 20, paddingTop: 8 },
})
