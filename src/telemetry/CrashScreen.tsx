import type { ErrorBoundaryProps } from 'expo-router'
import { useEffect } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useT } from '../lib/usePrefs'
import { Button } from '../ui/Button'
import { colors, fonts } from '../ui/theme'
import { reportError } from '.'

export function CrashScreen({ error, retry }: ErrorBoundaryProps) {
  const { t } = useT()
  useEffect(() => reportError(error), [error])
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{t('crash.title')}</Text>
      <Text style={styles.body}>{t('crash.body')}</Text>
      <Button label={t('crash.retry')} onPress={() => void retry()} />
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  title: { color: colors.text, fontFamily: fonts.title, fontSize: 22, textAlign: 'center' },
  body: { color: colors.mute, fontSize: 15, textAlign: 'center', marginBottom: 8 },
})
