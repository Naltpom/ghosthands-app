import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ApiError } from '../lib/api'
import { finishCode, pendingChallenge, verifyCode } from '../lib/twofa'
import { codeFor, type CodeKind } from '../lib/twofaCode'
import { useT } from '../lib/usePrefs'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { colors } from '../ui/theme'
import { TopBar } from '../ui/TopBar'

/** Second facteur d'une connexion Google ou Apple, ouvert par askCode. Fermer l'écran annule la connexion. */
export default function TwoFactor() {
  const { t } = useT()
  const [kind, setKind] = useState<CodeKind>('totp')
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const done = useRef(false)
  const challenge = useRef(pendingChallenge())

  useEffect(() => () => { if (!done.current) finishCode(null) }, [])

  const code = codeFor(kind, input)
  const submit = async () => {
    if (!code || !challenge.current || busy) return
    setBusy(true)
    setError(null)
    try {
      const user = await verifyCode(challenge.current, code, kind)
      done.current = true
      router.back()
      finishCode(user)
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0
      const spent = status === 401 && /challenge/i.test((e as Error).message)
      setError(t(spent ? 'twofa.expired' : status === 401 ? 'twofa.wrong' : status === 429 ? 'twofa.tooMany' : 'common.error'))
    } finally {
      setBusy(false)
    }
  }

  const switchKind = () => {
    setKind(kind === 'totp' ? 'recovery' : 'totp')
    setInput('')
    setError(null)
  }

  return (
    <SafeAreaView style={styles.screen}>
      <TopBar title={t('twofa.title')} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.text}>{t(kind === 'totp' ? 'twofa.totpText' : 'twofa.recoveryText')}</Text>
        <Field key={kind} label={t(kind === 'totp' ? 'twofa.code' : 'twofa.recoveryCode')} value={input} onChangeText={setInput} autoFocus
          keyboardType={kind === 'totp' ? 'number-pad' : 'default'} textContentType="oneTimeCode" autoComplete="one-time-code"
          maxLength={kind === 'totp' ? 7 : 12} onSubmitEditing={() => void submit()} />
        {error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
        <Button label={t(busy ? 'common.wait' : 'twofa.submit')} disabled={busy || !code} onPress={() => void submit()} />
        <Pressable accessibilityRole="button" onPress={switchKind} hitSlop={8}>
          <Text style={styles.link}>{t(kind === 'totp' ? 'twofa.useRecovery' : 'twofa.useTotp')}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20, paddingTop: 12, gap: 24 },
  content: { gap: 18, paddingBottom: 40 },
  text: { color: colors.text, fontSize: 16, lineHeight: 23 },
  link: { color: colors.accent, fontSize: 15, textAlign: 'center', paddingVertical: 8 },
  error: { color: colors.danger },
})
