import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Tap } from './Tap'
import { colors } from './theme'

export function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      {!!title && <Text style={listStyles.groupTitle} accessibilityRole="header">{title}</Text>}
      <View style={listStyles.group}>{children}</View>
    </View>
  )
}

export function Row({ label, value, onPress, danger, last, right }: {
  label: string; value?: string | null; onPress?: () => unknown; danger?: boolean; last?: boolean; right?: ReactNode
}) {
  const body = (
    <>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[listStyles.rowLabel, danger && { color: colors.danger }]}>{label}</Text>
        {!!value && <Text style={listStyles.rowValue} numberOfLines={1}>{value}</Text>}
      </View>
      {right ?? (onPress && <Text style={listStyles.chevron}>›</Text>)}
    </>
  )
  const style = [listStyles.row, !last && listStyles.rowLine]
  return onPress
    ? <Tap accessibilityRole="button" accessibilityHint={value ?? undefined} onPress={onPress}
        style={({ pressed }) => [style, pressed && { backgroundColor: colors.line }]}>{body}</Tap>
    : <View style={style}>{body}</View>
}

export const listStyles = StyleSheet.create({
  groupTitle: { color: colors.mute, fontSize: 13, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase', paddingHorizontal: 4 },
  group: { borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  row: { minHeight: 56, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowLabel: { color: colors.text, fontSize: 16, fontWeight: '500' },
  rowValue: { color: colors.mute, fontSize: 13, marginTop: 2 },
  chevron: { color: colors.mute, fontSize: 22 },
  chips: { flexDirection: 'row', gap: 8 },
  stack: { flexDirection: 'column', alignItems: 'stretch', gap: 10 },
})
