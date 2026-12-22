import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { MeButton } from './MeButton'
import { colors, fonts } from './theme'

/** Titre d'un onglet, avec ses actions et l'avatar (réglages) à droite. */
export function ScreenTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <View style={styles.bar}>
      <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>{title}</Text>
      <View style={styles.actions}>
        {children}
        <MeButton />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { flex: 1, color: colors.strong, fontSize: 28, fontFamily: fonts.title, letterSpacing: -0.5 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
})
