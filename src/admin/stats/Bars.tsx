import { useRef, type ComponentRef } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { LOCALES } from '../../lib/i18n'
import { useT } from '../../lib/usePrefs'
import { colors } from '../../ui/theme'

export interface Bar { key: string; label: string; value: number }

/** Colonnes avec leur nombre au-dessus ; `hot` met une colonne en avant. Défile jusqu'à la dernière quand tout ne tient pas. */
export function Bars({ bars, hot, height = 72 }: { bars: Bar[]; hot: number; height?: number }) {
  const { lang } = useT()
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const max = Math.max(...bars.map(b => b.value)) || 1
  return (
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bars}
      onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
      accessible accessibilityLabel={bars.map(b => `${b.label} ${b.value}`).join(', ')}>
      {bars.map((b, i) => (
        <View key={b.key} style={styles.column}>
          <Text style={[styles.count, !b.value && { color: colors.mute }]}>{b.value.toLocaleString(LOCALES[lang])}</Text>
          <View style={[styles.bar, { height: Math.max(3, (b.value / max) * height) }, i === hot && { backgroundColor: colors.accent }]} />
          <Text style={[styles.label, i === hot && { color: colors.accent }]}>{b.label}</Text>
        </View>
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  bars: { flexGrow: 1, alignItems: 'flex-end', gap: 3 },
  column: { flex: 1, minWidth: 20, alignItems: 'center', gap: 4 },
  count: { color: colors.strong, fontSize: 11, fontWeight: '700', fontVariant: ['tabular-nums'] },
  bar: { width: '100%', maxWidth: 24, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: '#47779C' },
  label: { color: colors.mute, fontSize: 11, fontVariant: ['tabular-nums'] },
})
