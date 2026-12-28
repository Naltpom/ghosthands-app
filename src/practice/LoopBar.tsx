import { Pressable, StyleSheet, Text, View } from 'react-native'
import { formatTime } from '../lib/practice'
import { useT } from '../lib/usePrefs'
import { Button } from '../ui/Button'
import { colors } from '../ui/theme'
import type { AB } from './loop'

interface Props { ab: AB | null; onSet: (point: 'a' | 'b') => void; onClear: () => void }

/** Les deux points de la boucle, l'étape où l'on en est et ce qu'il reste à toucher. */
export function LoopBar({ ab, onSet, onClear }: Props) {
  const { t } = useT()
  const a = ab && formatTime(ab.a)
  const b = ab?.b != null ? formatTime(ab.b) : null
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Point letter="A" label={t('loop.start')} value={a ?? t('loop.setHere')} set={!!a} next={!a} onPress={() => onSet('a')} />
        <Point letter="B" label={t('loop.end')} value={b ?? t(a ? 'loop.setHere' : 'loop.afterA')} set={!!b} next={!!a && !b} disabled={!a}
          onPress={() => onSet('b')} />
      </View>
      <View style={styles.row}>
        <Text style={styles.hint} accessibilityLiveRegion="polite">
          {a && b ? t('loop.on', { a, b }) : a ? t('loop.hintB', { a }) : t('loop.hintA')}
        </Text>
        {a && <Button label={t('loop.clear')} kind="chip" onPress={onClear} />}
      </View>
    </View>
  )
}

function Point({ letter, label, value, set, next, disabled, onPress }: {
  letter: string; label: string; value: string; set: boolean; next: boolean; disabled?: boolean; onPress: () => void
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${letter}, ${label}: ${value}`} accessibilityState={{ disabled, selected: set }}
      disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.point, next && styles.next, pressed && styles.pressed]}>
      <View style={[styles.badge, next && styles.next, set && styles.badgeSet]}>
        <Text style={[styles.letter, set && styles.letterSet]}>{letter}</Text>
      </View>
      <View style={styles.texts}>
        <Text style={styles.label} numberOfLines={1}>{label}</Text>
        <Text style={[styles.value, disabled && styles.off]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  point: { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1,
    borderColor: colors.border, backgroundColor: colors.card },
  next: { borderColor: colors.loop },
  pressed: { opacity: 0.7 },
  badge: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  badgeSet: { backgroundColor: colors.loop, borderColor: colors.loop },
  letter: { color: colors.text, fontSize: 15, fontWeight: '700' },
  letterSet: { color: colors.bg },
  texts: { flex: 1, minWidth: 0 },
  label: { color: colors.mute, fontSize: 12 },
  value: { color: colors.strong, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  off: { color: colors.mute },
  hint: { flex: 1, color: colors.mute, fontSize: 13, lineHeight: 18 },
})
