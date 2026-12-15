import { router } from 'expo-router'
import { useState } from 'react'
import { ScrollView, StyleSheet, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { changePassword } from '../../lib/account'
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

  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      await changePassword(current, next)
      setDone(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <TopBar title="Password" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {done ? (
          <>
            <Text style={styles.text} accessibilityLiveRegion="polite">Your password was changed. Your other devices were signed out.</Text>
            <Button label="Done" onPress={() => router.back()} />
          </>
        ) : (
          <>
            <Field label="Current password" value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password"
              textContentType="password" autoFocus />
            <Field label="New password" value={next} onChangeText={setNext} secureTextEntry autoComplete="new-password"
              textContentType="newPassword" hint="At least 8 characters." onSubmitEditing={() => void submit()} />
            {error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
            <Button label={busy ? 'Please wait…' : 'Change password'} disabled={busy || !current || next.length < 8} onPress={() => void submit()} />
            <Text style={styles.small}>Forgot it? Reset it on music.chapote.fr from the sign-in page.</Text>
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
