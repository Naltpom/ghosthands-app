import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { BackButton } from './BackButton'
import { colors } from './theme'

export function TopBar({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <View style={styles.bar}>
      <BackButton />
      <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>{title}</Text>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { flex: 1, color: colors.strong, fontSize: 22, fontWeight: '700' },
})
