import { router } from 'expo-router'
import { Pressable, StyleSheet, Text } from 'react-native'
import { colors } from './theme'

export function BackButton({ label = 'Back', glyph = '‹' }: { label?: string; glyph?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => router.back()} style={styles.btn} hitSlop={8}>
      <Text style={styles.glyph}>{glyph}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  btn: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  glyph: { color: colors.text, fontSize: 26, lineHeight: 28 },
})
