import { memo, useMemo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { dynamicOf, type Cell } from '../lib/compose'
import { useT } from '../lib/usePrefs'
import { Icon } from './Icon'
import { colors } from './theme'

export const ROW_H = 30
export const BEAT_W = 30
export const BAR_HEAD = 40

/**
 * Colonne de la grille : élément de batterie ou note ; `value` est la piste ou la note MIDI enregistrée dans la case.
 * `alt` : couleur d'une note confiée à l'autre main.
 */
export interface GridLane { value: number; name: string; color: string; bg: string; alt?: string }

export interface GridHandlers {
  toggle: (step: number, lane: number) => void
  paintStart: (step: number, lane: number) => void
  paint: (step: number, lane: number) => void
  select: (bar: number | null) => void
  duplicate: (bar: number) => void
  clear: (bar: number) => void
  remove: (bar: number) => void
}

interface Props {
  bar: number
  cells: Cell[]
  /** Cases recouvertes par une note tenue, clés `pas:colonne`. */
  held?: string[]
  lanes: GridLane[]
  sig: string
  perBar: number
  stepsPerBeat: number
  colW: number
  selected: boolean
  readOnly: boolean
  canRemove: boolean
  playStep: SharedValue<number>
  on: GridHandlers
}

export const barHeight = (perBar: number) => BAR_HEAD + perBar * ROW_H

/** Une mesure de la grille : le temps descend, une colonne par élément de la batterie ou par note (comme la piste du lecteur). */
export const GridBar = memo(function GridBar({ bar, cells, held, lanes, perBar, stepsPerBeat, colW, selected, readOnly, canRemove, playStep, on }: Props) {
  const { t } = useT()
  const first = bar * perBar
  const byCell = useMemo(() => {
    const col = new Map(lanes.map((l, i) => [l.value, i]))
    const m = new Map<number, [number, boolean]>()
    for (const [s, value, v, hand] of cells) {
      const i = col.get(value)
      if (i !== undefined) m.set((s - first) * lanes.length + i, [v, hand !== undefined])
    }
    return m
  }, [cells, first, lanes])
  const holds = useMemo(() => new Set(held), [held])

  const at = (x: number, y: number): [number, number] | null => {
    const lane = Math.floor((x - BEAT_W) / colW)
    const row = Math.floor(y / ROW_H)
    if (lane < 0 || lane >= lanes.length || row < 0 || row >= perBar) return null
    return [first + row, lanes[lane].value]
  }
  const tap = useTapGesture({
    runOnJS: true,
    enabled: !readOnly,
    onActivate: e => { const c = at(e.x, e.y); if (c) on.toggle(c[0], c[1]) },
  })
  const pan = usePanGesture({
    runOnJS: true,
    enabled: !readOnly,
    activateAfterLongPress: 220,
    onActivate: e => { const c = at(e.x, e.y); if (c) on.paintStart(c[0], c[1]) },
    onUpdate: e => { const c = at(e.x, e.y); if (c) on.paint(c[0], c[1]) },
  })
  const gesture = useCompetingGestures(pan, tap)

  const head = useAnimatedStyle(() => {
    const local = playStep.value - first
    const inside = local >= 0 && local < perBar
    return { opacity: inside ? 1 : 0, transform: [{ translateY: (inside ? Math.floor(local) : 0) * ROW_H }] }
  })

  return (
    <View style={{ height: barHeight(perBar) }}>
      <View style={styles.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('compose.bar', { n: bar + 1 })} accessibilityHint={t('compose.barHint')}
          accessibilityState={{ expanded: selected }} disabled={readOnly} onPress={() => on.select(selected ? null : bar)} style={styles.barName} hitSlop={6}>
          <Text style={[styles.barText, selected && { color: colors.accent }]}>{t('compose.bar', { n: bar + 1 })}</Text>
          {!readOnly && <Text style={styles.dots}>{selected ? '×' : '•••'}</Text>}
        </Pressable>
        {selected && (
          <View style={styles.actions}>
            <BarAction icon="copy" label={t('compose.duplicate')} a11y={t('compose.barAction', { action: t('compose.duplicate'), n: bar + 1 })} onPress={() => on.duplicate(bar)} />
            <BarAction icon="close" label={t('compose.clear')} a11y={t('compose.barAction', { action: t('compose.clear'), n: bar + 1 })} onPress={() => on.clear(bar)} />
            {canRemove && <BarAction icon="trash" label={t('compose.deleteBar')} a11y={t('compose.barAction', { action: t('compose.deleteBar'), n: bar + 1 })} onPress={() => on.remove(bar)} />}
          </View>
        )}
      </View>
      <GestureDetector gesture={gesture}>
        <View>
          {Array.from({ length: perBar }, (_, row) => {
            const beatStart = row % stepsPerBeat === 0
            const beat = Math.floor(row / stepsPerBeat)
            return (
              <View key={row} style={[styles.row, beatStart && styles.beatRow, row === 0 && styles.barRow]}>
                <Text style={[styles.beat, beatStart && styles.beatOn]} importantForAccessibility="no">
                  {beatStart ? beat + 1 : '·'}
                </Text>
                {lanes.map((lane, i) => {
                  const name = lane.name
                  const c = byCell.get(row * lanes.length + i)
                  const d = c ? dynamicOf(c[0]) : null
                  const sub = row % stepsPerBeat
                  return (
                    <View key={lane.value} style={[styles.cell, { width: colW, backgroundColor: lane.bg }]}
                      accessible accessibilityRole="button" accessibilityState={{ selected: d !== null, disabled: readOnly }}
                      accessibilityLabel={t(sub ? 'compose.cellStep' : 'compose.cell', { name, bar: bar + 1, beat: beat + 1, step: sub + 1 })}
                      accessibilityValue={d ? { text: t(`compose.${d}`) } : undefined}
                      accessibilityActions={readOnly ? undefined : [{ name: 'activate' }]}
                      onAccessibilityAction={() => on.toggle(first + row, lane.value)}>
                      {!d && holds.has(`${first + row}:${lane.value}`) && <View style={[styles.hold, { backgroundColor: lane.color }]} />}
                      {d && <View style={[styles.note, styles[d], { backgroundColor: c?.[1] ? lane.alt ?? lane.color : lane.color }]} />}
                    </View>
                  )
                })}
              </View>
            )
          })}
          <Animated.View pointerEvents="none" style={[styles.playhead, head]} />
        </View>
      </GestureDetector>
    </View>
  )
}, (a, b) => a.sig === b.sig && a.lanes === b.lanes && a.selected === b.selected && a.colW === b.colW && a.perBar === b.perBar && a.readOnly === b.readOnly
  && a.canRemove === b.canRemove && a.bar === b.bar && a.on === b.on)

function BarAction({ icon, label, a11y, onPress }: { icon: 'copy' | 'close' | 'trash'; label: string; a11y: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={onPress} hitSlop={4}
      style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}>
      <Icon name={icon} size={16} color={colors.text} />
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  head: { height: BAR_HEAD, flexDirection: 'row', alignItems: 'center', gap: 8 },
  barName: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36, paddingRight: 8 },
  barText: { color: colors.mute, fontSize: 12, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
  dots: { color: colors.mute, fontSize: 12 },
  actions: { flex: 1, flexDirection: 'row', gap: 6, justifyContent: 'flex-end' },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 10, borderRadius: 999, backgroundColor: colors.line },
  actionText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  row: { flexDirection: 'row', height: ROW_H, borderTopWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(148,163,184,0.08)' },
  beatRow: { borderColor: 'rgba(148,163,184,0.22)' },
  barRow: { borderTopWidth: 1, borderColor: 'rgba(148,163,184,0.4)' },
  beat: { width: BEAT_W, color: 'rgba(148,163,184,0.35)', fontSize: 11, textAlign: 'center', lineHeight: ROW_H, fontVariant: ['tabular-nums'] },
  beatOn: { color: colors.mute, fontWeight: '700' },
  cell: { height: ROW_H - 1, alignItems: 'center', justifyContent: 'center' },
  note: { borderRadius: 6 },
  hold: { width: 8, height: ROW_H + 1, opacity: 0.6, borderRadius: 2 },
  ghost: { width: '42%', height: 10, opacity: 0.55 },
  normal: { width: '72%', height: 18, opacity: 0.9 },
  accent: { width: '80%', height: 22, borderWidth: 2, borderColor: colors.strong },
  playhead: { position: 'absolute', left: BEAT_W, right: 0, top: 0, height: ROW_H, backgroundColor: 'rgba(125,211,252,0.16)',
    borderTopWidth: 2, borderColor: colors.accent },
})
