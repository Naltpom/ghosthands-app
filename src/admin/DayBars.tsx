import { useRef, type ComponentRef } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { colors } from '../ui/theme'

/** Une colonne par jour, nombre au-dessus et jour du mois dessous ; défile jusqu'à aujourd'hui quand tout ne tient pas. */
export function DayBars({ days }: { days: { day: string; count: number }[] }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const max = Math.max(1, ...days.map(d => d.count))
  return (
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bars}
      onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
      accessible accessibilityLabel={days.map(d => `${d.day} ${d.count}`).join(', ')}>
      {days.map((d, i) => {
        const today = i === days.length - 1
        return (
          <View key={d.day} style={styles.column}>
            <Text style={[styles.count, !d.count && { color: colors.mute }]}>{d.count}</Text>
            <View style={[styles.bar, { height: Math.max(3, (d.count / max) * HEIGHT), backgroundColor: today ? colors.accent : colors.border }]} />
            <Text style={[styles.day, today && { color: colors.accent }]}>{d.day.slice(8)}</Text>
          </View>
        )
      })}
    </ScrollView>
  )
}

const HEIGHT = 80

const styles = StyleSheet.create({
  bars: { flexGrow: 1, alignItems: 'flex-end', gap: 4 },
  column: { flex: 1, minWidth: 22, alignItems: 'center', gap: 4 },
  count: { color: colors.strong, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  bar: { alignSelf: 'stretch', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  day: { color: colors.mute, fontSize: 11, fontVariant: ['tabular-nums'] },
})
