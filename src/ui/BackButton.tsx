import { router } from 'expo-router'
import { Pressable, StyleSheet, Text } from 'react-native'
import { colors } from './theme'
import { useT } from '../lib/usePrefs'

export function BackButton({ label, glyph = '‹' }: { label?: string; glyph?: string }) {
  const { t } = useT()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? t('common.back')} onPress={() => router.back()} style={styles.btn} hitSlop={8}>
      <Text style={styles.glyph}>{glyph}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  btn: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  glyph: { color: colors.text, fontSize: 26, lineHeight: 28 },
})
