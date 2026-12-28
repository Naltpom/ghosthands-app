import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import type { Hold } from '../instruments/common/useSongNow'
import { formatTime, type Section } from '../lib/practice'
import { useT } from '../lib/usePrefs'
import { Button } from '../ui/Button'
import type { Clock } from '../ui/Highway'
import { colors } from '../ui/theme'
import { usePlayhead } from '../ui/usePlayhead'
import { MIN_LOOP, passage, snapTo, stepTo, type AB } from './loop'
import { LoopStatus } from './LoopStatus'

interface Props {
  clock: Clock
  hold: Hold
  ab: AB | null
  /** Fin de la partie jouable du morceau. */
  end: number
  /** Points où A et B s'accrochent. */
  points: number[]
  /** Barres de la frise, de 0 à 1. */
  levels: number[]
  sections: Section[]
  /** Bouton de lecture de l'écran, entre les réglages de A et de B. */
  play: ReactNode
  onSeek: (t: number) => void
  /** Nouveau passage, joué à partir de `from` ; rend faux s'il est refusé. */
  onChange: (next: AB | null, from?: number) => boolean
}

type Grip = 'a' | 'b' | 'head'

/** Marge de chaque côté de la frise, où tiennent les lettres et le doigt quand A ou B est au bord. */
const SIDE = 24
const HEAD_H = 26
const WAVE_H = 52
/** Distance au doigt pour attraper un repère, par sa lettre ou dans la frise. */
const REACH_LETTER = 44
const REACH_WAVE = 18
/** Déplacer B fait entendre les dernières secondes du passage. */
const LEAD_IN = 2

/** Frise du morceau : A et B se glissent autour du passage à répéter, qu'on entend dès qu'on lâche. */
export function PassageBar({ clock, hold, ab, end, points, levels, sections, play, onSeek, onChange }: Props) {
  const { t } = useT()
  const saved = { a: ab?.a ?? 0, b: ab?.b ?? end }
  const [draft, setDraft] = useState<AB | null>(null)
  const { a, b } = draft ?? saved
  const moving = useRef<{ grip: Grip; at: AB; offset: number }>({ grip: 'head', at: saved, offset: SIDE })
  const [width, setWidth] = useState(0)
  const scale = useSharedValue(0)
  const { pos, dragging, drop } = usePlayhead(clock, hold, saved.a, saved.b)
  useEffect(() => { scale.value = width / end }, [width, end, scale])

  const x = (time: number) => (time / end) * width
  const boundsOf = (grip: 'a' | 'b', at: AB): [number, number] => (grip === 'a' ? [0, at.b - MIN_LOOP] : [at.a + MIN_LOOP, end])
  const commit = (next: AB, grip: 'a' | 'b') => {
    setDraft(null)
    if (next[grip] === saved[grip]) return
    onChange(passage(next.a, next.b, end), grip === 'a' ? next.a : Math.max(next.a, next.b - LEAD_IN))
  }
  const step = (grip: 'a' | 'b', dir: 1 | -1) => commit({ ...saved, [grip]: stepTo(points, saved[grip], dir, ...boundsOf(grip, saved)) }, grip)

  const move = (touchX: number) => {
    const m = moving.current
    const at = ((touchX - m.offset) / width) * end
    if (m.grip === 'head') { pos.value = Math.min(saved.b, Math.max(saved.a, at)); return }
    const next = snapTo(points, at, ...boundsOf(m.grip, m.at))
    if (next === m.at[m.grip]) return
    m.at = { ...m.at, [m.grip]: next }
    setDraft(m.at)
  }
  const pan = usePanGesture({
    runOnJS: true,
    enabled: width > 0,
    minDistance: 0,
    onBegin: e => {
      const da = e.x - SIDE - x(saved.a)
      const db = e.x - SIDE - x(saved.b)
      const grip = Math.abs(da) <= Math.abs(db) ? 'a' : 'b'
      const gap = grip === 'a' ? da : db
      const near = Math.abs(gap) <= (e.y < HEAD_H ? REACH_LETTER : REACH_WAVE)
      moving.current = { grip: near ? grip : 'head', at: saved, offset: near ? SIDE + gap : SIDE }
      if (near) return
      dragging.value = true
      move(e.x)
    },
    onUpdate: e => move(e.x),
    onFinalize: () => {
      const { grip, at } = moving.current
      if (grip !== 'head') { commit(at, grip); return }
      if (!dragging.value) return
      const to = pos.value
      drop()
      onSeek(to)
    },
  })

  const head = useAnimatedStyle(() => ({ transform: [{ translateX: pos.value * scale.value }] }))

  return (
    <View style={styles.wrap}>
      <LoopStatus ab={draft ? passage(a, b, end) : ab} onClear={() => onChange(null)} />
      <GestureDetector gesture={pan}>
        <View style={styles.touch} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <View style={styles.strip} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
            <View style={styles.wave}>
              {levels.map((level, i) => {
                const at = ((i + 0.5) / levels.length) * end
                return <View key={i} style={[styles.level, { height: 6 + level * (WAVE_H - 6) }, at >= a && at <= b && (draft || ab) && styles.levelOn]} />
              })}
            </View>
            {sections.slice(1).map((s, i) => <View key={i} style={[styles.tick, { left: x(s.start) }]} />)}
            <Animated.View style={[styles.head, head]} />
            <Handle letter="A" left={x(a)} />
            <Handle letter="B" left={x(b)} />
          </View>
        </View>
      </GestureDetector>
      <View style={styles.row}>
        <Point letter="A" name={t('loop.start')} value={a} onStep={dir => step('a', dir)} />
        {play}
        <Point letter="B" name={t('loop.end')} value={b} onStep={dir => step('b', dir)} />
      </View>
      {sections.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Button label={t('play.wholeSong')} kind={ab ? 'chip' : 'chipOn'} onPress={() => onChange(null)} />
          {sections.map((s, i) => (
            <Button key={i} label={s.name} kind={ab?.a === s.start && ab.b === s.end ? 'chipOn' : 'chip'}
              onPress={() => onChange(passage(s.start, s.end, end), s.start)} />
          ))}
        </ScrollView>
      )}
    </View>
  )
}

function Handle({ letter, left }: { letter: 'A' | 'B'; left: number }) {
  return (
    <View style={[styles.handle, { left }]} pointerEvents="none">
      <View style={[styles.badge, letter === 'A' ? styles.badgeA : styles.badgeB]}><Text style={styles.letter}>{letter}</Text></View>
    </View>
  )
}

function Point({ letter, name, value, onStep }: { letter: string; name: string; value: number; onStep: (dir: 1 | -1) => void }) {
  const { t } = useT()
  const button = (dir: 1 | -1) => (
    <Pressable accessibilityRole="button" accessibilityLabel={t(dir < 0 ? 'loop.earlier' : 'loop.later', { point: name })}
      onPress={() => onStep(dir)} style={({ pressed }) => [styles.step, pressed && styles.pressed]}>
      <Text style={styles.sign}>{dir < 0 ? '−' : '+'}</Text>
    </Pressable>
  )
  return (
    <View style={styles.point}>
      {button(-1)}
      <View style={styles.time} accessible accessibilityLabel={`${name}, ${formatTime(value)}`}>
        <Text style={styles.small}>{letter}</Text>
        <Text style={styles.value}>{formatTime(value)}</Text>
      </View>
      {button(1)}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  touch: { paddingHorizontal: SIDE },
  strip: { height: HEAD_H + WAVE_H },
  wave: { position: 'absolute', left: 0, right: 0, top: HEAD_H, height: WAVE_H, flexDirection: 'row', alignItems: 'center', gap: 2 },
  level: { flex: 1, borderRadius: 2, backgroundColor: '#4A587A' },
  levelOn: { backgroundColor: colors.loop },
  tick: { position: 'absolute', top: HEAD_H - 6, width: 1, height: 6, backgroundColor: colors.mute },
  head: { position: 'absolute', left: -1, top: HEAD_H, width: 2, height: WAVE_H, backgroundColor: colors.strong },
  handle: { position: 'absolute', top: 0, bottom: 0, width: 2, marginLeft: -1, backgroundColor: colors.loop },
  badge: { position: 'absolute', top: 0, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.loop, alignItems: 'center', justifyContent: 'center' },
  badgeA: { right: 0, borderTopRightRadius: 2 },
  badgeB: { left: 0, borderTopLeftRadius: 2 },
  letter: { color: colors.bg, fontSize: 13, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  point: { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', borderRadius: 14, backgroundColor: colors.bg },
  step: { width: 44, height: 52, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  sign: { color: colors.text, fontSize: 20 },
  time: { flex: 1, alignItems: 'center' },
  small: { color: colors.loop, fontSize: 12, fontWeight: '700' },
  value: { color: colors.strong, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  chips: { gap: 8 },
})
