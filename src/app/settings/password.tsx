import { router } from 'expo-router'
import { useState } from 'react'
import { ScrollView, StyleSheet, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { changePassword } from '../../lib/account'
import { ApiError } from '../../lib/api'
import { useT } from '../../lib/usePrefs'
import { Button } from '../../ui/Button'
import { Field } from '../../ui/Field'
import { colors } from '../../ui/theme'
import { TopBar } from '../../ui/TopBar'

export default function Password() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const { t } = useT()

  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      await changePassword(current, next)
      setDone(true)
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0
      setError(t(status === 403 ? 'password.wrong' : status === 422 ? 'password.short' : status === 429 ? 'password.tooMany' : 'common.error'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <TopBar title={t('password.title')} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {done ? (
          <>
            <Text style={styles.text} accessibilityLiveRegion="polite">{t('password.changed')}</Text>
            <Button label={t('common.done')} onPress={() => router.back()} />
          </>
        ) : (
          <>
            <Field label={t('password.current')} value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password"
              textContentType="password" autoFocus />
            <Field label={t('password.new')} value={next} onChangeText={setNext} secureTextEntry autoComplete="new-password"
              textContentType="newPassword" hint={t('password.newHint')} onSubmitEditing={() => void submit()} />
            {error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
            <Button label={t(busy ? 'common.wait' : 'password.submit')} disabled={busy || !current || next.length < 8} onPress={() => void submit()} />
            <Text style={styles.small}>{t('password.forgot')}</Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20, paddingTop: 12, gap: 24 },
  content: { gap: 18, paddingBottom: 40 },
  text: { color: colors.text, fontSize: 16, lineHeight: 23 },
  small: { color: colors.mute, fontSize: 13, textAlign: 'center' },
  error: { color: colors.danger },
})
