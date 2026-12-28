import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { formatTime, seekTime } from '../lib/practice'
import type { Clock } from './Highway'
import type { Hold } from '../instruments/common/useSongNow'
import { colors } from './theme'
import { usePlayhead } from './usePlayhead'
import { useT } from '../lib/usePrefs'
import type { AB } from '../practice/loop'

interface Props {
  clock: Clock
  hold?: Hold
  /** Partie jouable : le passage en boucle, ou jusqu'à la fin de l'aperçu. */
  start: number
  end: number
  /** Fin affichée de la barre : la durée complète du morceau quand on n'a que l'aperçu. */
  total: number
  /** Passage en boucle : la barre montre ses deux points. */
  ab?: AB | null
  onSeek: (t: number) => void
}

const THUMB = 16

/** Barre de progression du morceau, déplaçable ; la position avance sur le fil de l'interface. */
export function Scrubber({ clock, hold, start, end, total, ab, onSeek }: Props) {
  const { t } = useT()
  const width = useSharedValue(0)
  const { pos, dragging, drop } = usePlayhead(clock, hold, start, end)
  const shown = useSharedValue(Math.floor(clock.song))
  const bounds = useSharedValue([start, end, total])
  const [second, setSecond] = useState(Math.floor(clock.song))

  useEffect(() => { bounds.value = [start, end, total] }, [start, end, total, bounds])

  useAnimatedReaction(() => Math.floor(pos.value), sec => {
    if (sec === shown.value) return
    shown.value = sec
    scheduleOnRN(setSecond, sec)
  })

  const fromX = (x: number) => {
    'worklet'
    const [s, e, t] = bounds.value
    return seekTime(width.value > 0 ? x / width.value : 0, s, e, t)
  }

  const pan = usePanGesture({
    minDistance: 0,
    hitSlop: { vertical: 12 },
    onBegin: ev => {
      'worklet'
      dragging.value = true
      pos.value = fromX(ev.x)
    },
    onUpdate: ev => {
      'worklet'
      pos.value = fromX(ev.x)
    },
    onFinalize: () => {
      'worklet'
      if (!dragging.value) return
      drop()
      scheduleOnRN(onSeek, pos.value)
    },
  })

  const span = Math.max(total, 0.001)
  const playable = ab ? 1 : Math.min(1, end / span)
  const pctOf = (t: number) => `${(Math.min(total, t) / span) * 100}%` as const

  const fill = useAnimatedStyle(() => {
    const [s, , t] = bounds.value
    const scale = width.value / Math.max(t, 0.001)
    return { left: s * scale, width: Math.max(0, pos.value - s) * scale }
  })
  const thumb = useAnimatedStyle(() => {
    const x = (pos.value / Math.max(bounds.value[2], 0.001)) * width.value
    return { transform: [{ translateX: x - THUMB / 2 }, { scale: dragging.value ? 1.35 : 1 }] }
  })

  const step = (delta: number) => onSeek(Math.min(end, Math.max(start, second + delta)))

  return (
    <View style={styles.wrap}>
      <GestureDetector gesture={pan}>
        <View style={styles.hit} onLayout={e => { width.value = e.nativeEvent.layout.width }}
          accessible accessibilityRole="adjustable" accessibilityLabel={t('play.songPosition')}
          accessibilityValue={{ text: t('play.position', { at: formatTime(second), total: formatTime(total) }) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={e => step(e.nativeEvent.actionName === 'increment' ? 5 : -5)}>
          <View style={styles.track}>
            {playable < 1 && <View style={[styles.locked, { left: `${playable * 100}%` }]} />}
            {ab && <View style={[styles.band, { left: pctOf(ab.a), width: pctOf(ab.b - ab.a) }]} />}
            <Animated.View style={[styles.fill, fill]} />
          </View>
          {ab && <View style={[styles.mark, { left: pctOf(ab.a) }]}><Text style={[styles.markText, styles.markA]}>A</Text></View>}
          {ab && <View style={[styles.mark, { left: pctOf(ab.b) }]}><Text style={[styles.markText, styles.markB]}>B</Text></View>}
          <Animated.View style={[styles.thumb, thumb]} />
        </View>
      </GestureDetector>
      <View style={styles.times}>
        <Text style={styles.time}>{formatTime(second)}</Text>
        <Text style={styles.time}>{formatTime(total)}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: 2 },
  hit: { height: 28, justifyContent: 'center' },
  track: { height: 4, borderRadius: 2, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { position: 'absolute', top: 0, bottom: 0, backgroundColor: colors.accent },
  locked: { position: 'absolute', right: 0, top: 0, bottom: 0, backgroundColor: colors.line },
  band: { position: 'absolute', top: 0, bottom: 0, backgroundColor: colors.loop, opacity: 0.5 },
  mark: { position: 'absolute', top: 4, bottom: 4, width: 2, marginLeft: -1, backgroundColor: colors.loop },
  markText: { position: 'absolute', top: -14, width: 12, color: colors.loop, fontSize: 12, lineHeight: 14, fontWeight: '700' },
  markA: { right: 0, textAlign: 'right' },
  markB: { left: 0 },
  thumb: { position: 'absolute', left: 0, width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: colors.strong },
  times: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { color: colors.mute, fontSize: 12, fontVariant: ['tabular-nums'] },
})
