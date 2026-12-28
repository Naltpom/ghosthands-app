import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useFrameCallback, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { formatTime, seekTime } from '../lib/practice'
import type { Clock } from './Highway'
import type { Hold } from '../instruments/common/useSongNow'
import { colors } from './theme'
import { useT } from '../lib/usePrefs'
import type { AB } from '../practice/loop'

interface Props {
  clock: Clock
  hold?: Hold
  /** Partie jouable : début et fin (fin de l'aperçu ou de la section). */
  start: number
  end: number
  /** Fin affichée de la barre : la durée complète du morceau quand on n'a que l'aperçu. */
  total: number
  /** Boucle A-B en cours : la barre garde tout le morceau et montre les deux points. */
  ab?: AB | null
  onSeek: (t: number) => void
}

const THUMB = 16

/** Barre de progression du morceau, déplaçable ; la position avance sur le fil de l'interface. */
export function Scrubber({ clock, hold, start, end, total, ab, onSeek }: Props) {
  const { t } = useT()
  const origin = ab ? 0 : start
  const width = useSharedValue(0)
  const wall = useSharedValue(clock.wallMs)
  const song = useSharedValue(clock.song)
  const rate = useSharedValue(clock.rate)
  const pos = useSharedValue(clock.song)
  const shown = useSharedValue(Math.floor(clock.song))
  const dragging = useSharedValue(false)
  const bounds = useSharedValue([start, end, total, origin])
  const [second, setSecond] = useState(Math.floor(clock.song))

  useEffect(() => {
    wall.value = clock.wallMs
    song.value = clock.song
    rate.value = clock.rate
  }, [clock, wall, song, rate])
  useEffect(() => { bounds.value = [start, end, total, origin] }, [start, end, total, origin, bounds])

  useFrameCallback(() => {
    'worklet'
    if (!dragging.value) {
      const [s, e] = bounds.value
      const at = hold && hold.value >= 0 ? hold.value : song.value + ((Date.now() - wall.value) / 1000) * rate.value
      pos.value = Math.min(e, Math.max(s, at))
    }
    const sec = Math.floor(pos.value)
    if (sec !== shown.value) {
      shown.value = sec
      scheduleOnRN(setSecond, sec)
    }
  })

  const fromX = (x: number) => {
    'worklet'
    const [s, e, t, o] = bounds.value
    return seekTime(width.value > 0 ? x / width.value : 0, s, e, t, o)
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
      dragging.value = false
      song.value = pos.value
      wall.value = Date.now()
      scheduleOnRN(onSeek, pos.value)
    },
  })

  const span = Math.max(total - origin, 0.001)
  const playable = ab ? 1 : Math.min(1, (end - start) / span)
  const pctOf = (t: number) => `${(Math.min(total, t) / span) * 100}%` as const

  const fill = useAnimatedStyle(() => {
    const [s, , t, o] = bounds.value
    const scale = width.value / Math.max(t - o, 0.001)
    return { left: (s - o) * scale, width: Math.max(0, pos.value - s) * scale }
  })
  const thumb = useAnimatedStyle(() => {
    const [, , t, o] = bounds.value
    const x = (Math.max(0, pos.value - o) / Math.max(t - o, 0.001)) * width.value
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
            {ab?.b != null && <View style={[styles.band, { left: pctOf(ab.a), width: pctOf(ab.b - ab.a) }]} />}
            <Animated.View style={[styles.fill, fill]} />
          </View>
          {ab && <View style={[styles.mark, { left: pctOf(ab.a) }]}><Text style={[styles.markText, styles.markA]}>A</Text></View>}
          {ab?.b != null && <View style={[styles.mark, { left: pctOf(ab.b) }]}><Text style={[styles.markText, styles.markB]}>B</Text></View>}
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
