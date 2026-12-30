import { StyleSheet, Text, View } from 'react-native'
import { colors } from '../../ui/theme'
import { percent } from '../insights'
import { adminStyles } from '../ui'

/** Titre d'un graphique dans une carte qui en a plusieurs. */
export function ChartTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={styles.between}>
      <Text style={styles.text}>{title}</Text>
      {hint ? <Text style={adminStyles.meta}>{hint}</Text> : null}
    </View>
  )
}

/** Nombre de comptes et part du total, avec sa barre. */
export function ShareRow({ label, users, total }: { label: string; users: number; total: number }) {
  const pct = Math.min(100, percent(users, total))
  return (
    <View style={{ gap: 6 }} accessible accessibilityLabel={`${label} ${users}, ${pct} %`}>
      <View style={styles.between}>
        <Text style={[styles.text, { flexShrink: 1 }]}>{label}</Text>
        <Text style={adminStyles.meta}><Text style={styles.strong}>{users}</Text> · {pct} %</Text>
      </View>
      <View style={styles.track}><View style={[styles.fill, { width: `${pct}%` }]} /></View>
    </View>
  )
}

export function ValueRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.between}>
      <Text style={[styles.text, { flex: 1 }]} numberOfLines={1}>{label}</Text>
      <Text style={adminStyles.meta}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 },
  text: { color: colors.text, fontSize: 14 },
  strong: { color: colors.strong, fontWeight: '700' },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.accent },
})
