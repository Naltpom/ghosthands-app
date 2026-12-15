import { router } from 'expo-router'
import { useState } from 'react'
import { ScrollView, StyleSheet, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { confirmEmailChange, requestEmailChange } from '../../lib/account'
import { useSession } from '../../lib/session'
import { Button } from '../../ui/Button'
import { Field } from '../../ui/Field'
import { colors } from '../../ui/theme'
import { TopBar } from '../../ui/TopBar'

export default function Email() {
  const { user, reload } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [ticket, setTicket] = useState<{ ticket: string; email: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try { await task() } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.') } finally { setBusy(false) }
  }

  const send = () => run(async () => { setTicket(await requestEmailChange(email.trim(), password)); setCode('') })
  const confirm = () => run(async () => {
    if (!ticket) return
    await confirmEmailChange(ticket.ticket, code)
    await reload()
    router.back()
  })

  return (
    <SafeAreaView style={styles.screen}>
      <TopBar title="Email" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {ticket ? (
          <>
            <Text style={styles.text}>We sent a 6-digit code to <Text style={styles.strong}>{ticket.email}</Text>. It expires in 15 minutes.</Text>
            <Field label="Code" value={code} onChangeText={t => setCode(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad"
              autoComplete="one-time-code" textContentType="oneTimeCode" autoFocus onSubmitEditing={() => void confirm()} />
            {error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
            <Button label={busy ? 'Please wait…' : 'Confirm'} disabled={busy || code.length !== 6} onPress={() => void confirm()} />
            <Button label="Send a new code" kind="ghost" disabled={busy} onPress={() => void send()} />
          </>
        ) : (
          <>
            <Text style={styles.text}>Current email: <Text style={styles.strong}>{user?.email}</Text></Text>
            <Field label="New email" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email"
              textContentType="emailAddress" autoFocus />
            <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password"
              textContentType="password" hint="To make sure it is you." onSubmitEditing={() => void send()} />
            {error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
            <Button label={busy ? 'Please wait…' : 'Send a code'} disabled={busy || !email.includes('@') || !password} onPress={() => void send()} />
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
  strong: { color: colors.strong, fontWeight: '600' },
  error: { color: colors.danger },
})
