import * as Clipboard from 'expo-clipboard'
import { useCallback, useEffect, useState } from 'react'
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ApiError } from '../../lib/api'
import { disableTotp, enableTotp, newRecoveryCodes, setupTotp, twoFactorStatus, type TwoFactorStatus } from '../../lib/twofa'
import { groupedSecret, recoveryCode, totpCode } from '../../lib/twofaCode'
import { useT } from '../../lib/usePrefs'
import { Button } from '../../ui/Button'
import { Field } from '../../ui/Field'
import { colors } from '../../ui/theme'
import { TopBar } from '../../ui/TopBar'

type Step =
  | { name: 'status' }
  | { name: 'setup'; secret: string; uri: string }
  | { name: 'codes'; codes: string[] }
  | { name: 'confirm'; action: 'disable' | 'recovery' }

/** Double authentification par application d'authentification : activer, nouveaux codes de secours, désactiver. */
export default function Security() {
  const { t } = useT()
  const [status, setStatus] = useState<TwoFactorStatus | null>(null)
  const [step, setStep] = useState<Step>({ name: 'status' })
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)

  const load = useCallback(async () => {
    try { setStatus(await twoFactorStatus()) } catch { setError(t('common.error')) }
  }, [t])
  useEffect(() => { void load() }, [load])

  const go = (next: Step) => {
    setStep(next)
    setInput('')
    setError(null)
    setNote(null)
  }

  const run = async (task: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await task()
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0
      const onSite = status === 403 && (e as Error).message === 'two_factor_on_site'
      setError(t(onSite ? 'security.onSite' : status === 400 ? 'twofa.wrong' : status === 429 ? 'twofa.tooMany' : 'common.error'))
    } finally {
      setBusy(false)
    }
  }

  const copy = async (text: string) => {
    await Clipboard.setStringAsync(text)
    setNote(t('security.copied'))
  }

  const code = totpCode(input)
  const codeField = (
    <Field label={t('twofa.code')} value={input} onChangeText={setInput} keyboardType="number-pad" textContentType="oneTimeCode"
      autoComplete="one-time-code" maxLength={7} autoFocus />
  )
  const feedback = (
    <>
      {error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
      {note && <Text style={styles.note} accessibilityLiveRegion="polite">{note}</Text>}
    </>
  )

  let body
  if (step.name === 'setup') {
    body = (
      <>
        <Text style={styles.text}>{t('security.setupText')}</Text>
        <Button label={t('security.openApp')} onPress={() => void Linking.openURL(step.uri).catch(() => setNote(t('security.noApp')))} />
        <View style={styles.card}>
          <Text style={styles.label}>{t('security.key')}</Text>
          <Text style={styles.secret} selectable>{groupedSecret(step.secret)}</Text>
          <Button label={t('security.copyKey')} kind="chip" onPress={() => void copy(step.secret)} />
        </View>
        <Text style={styles.text}>{t('security.confirmText')}</Text>
        {codeField}
        {feedback}
        <Button label={t(busy ? 'common.wait' : 'security.enable')} disabled={busy || !code} onPress={() => void run(async () => {
          const out = await enableTotp(code!)
          await load()
          go({ name: 'codes', codes: out.recovery_codes })
        })} />
        <Button label={t('common.cancel')} kind="ghost" onPress={() => go({ name: 'status' })} />
      </>
    )
  } else if (step.name === 'codes') {
    body = (
      <>
        <Text style={styles.text}>{t('security.codesText')}</Text>
        <View style={styles.card}>
          {step.codes.map(c => <Text key={c} style={styles.secret} selectable>{c}</Text>)}
        </View>
        {feedback}
        <Button label={t('security.copyCodes')} kind="chip" onPress={() => void copy(step.codes.join('\n'))} />
        <Button label={t('security.saved')} onPress={() => go({ name: 'status' })} />
      </>
    )
  } else if (step.name === 'confirm') {
    const disable = step.action === 'disable'
    const disableCode = totpCode(input) ?? recoveryCode(input)
    body = (
      <>
        <Text style={styles.text}>{t(disable ? 'security.disableText' : 'security.recoveryText')}</Text>
        {disable
          ? <Field label={t('security.codeOrRecovery')} value={input} onChangeText={setInput} textContentType="oneTimeCode" autoFocus maxLength={12} />
          : codeField}
        {feedback}
        <Button label={t(busy ? 'common.wait' : disable ? 'security.disable' : 'security.newCodes')}
          disabled={busy || (disable ? !disableCode : !code)} onPress={() => void run(async () => {
            if (disable) {
              await disableTotp(disableCode!)
              await load()
              go({ name: 'status' })
              setNote(t('security.disabled'))
            } else {
              go({ name: 'codes', codes: (await newRecoveryCodes(code!)).recovery_codes })
            }
          })} />
        <Button label={t('common.cancel')} kind="ghost" onPress={() => go({ name: 'status' })} />
      </>
    )
  } else if (!status) {
    body = <>{feedback}{!error && <Text style={styles.text}>{t('common.wait')}</Text>}</>
  } else if (status.totp_enabled) {
    body = (
      <>
        <Text style={styles.on}>{t('security.on')}</Text>
        <Text style={styles.text}>{t('security.onText', { count: String(status.recovery_remaining) })}</Text>
        {feedback}
        <Button label={t('security.newCodes')} kind="chip" onPress={() => go({ name: 'confirm', action: 'recovery' })} />
        <Button label={t('security.disable')} kind="ghost" onPress={() => go({ name: 'confirm', action: 'disable' })} />
      </>
    )
  } else {
    body = (
      <>
        <Text style={styles.text}>{t(status.enabled ? 'security.passkeyText' : 'security.offText')}</Text>
        {feedback}
        <Button label={t(busy ? 'common.wait' : 'security.start')} disabled={busy} onPress={() => void run(async () => {
          const out = await setupTotp()
          go({ name: 'setup', secret: out.secret, uri: out.otpauth_uri })
        })} />
      </>
    )
  }

  return (
    <SafeAreaView style={styles.screen}>
      <TopBar title={t('security.title')} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">{body}</ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20, paddingTop: 12, gap: 24 },
  content: { gap: 18, paddingBottom: 40 },
  text: { color: colors.text, fontSize: 16, lineHeight: 23 },
  on: { color: colors.free, fontSize: 16, fontWeight: '700' },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 16, gap: 10 },
  label: { color: colors.mute, fontSize: 13, fontWeight: '600' },
  secret: { color: colors.strong, fontSize: 18, fontVariant: ['tabular-nums'], letterSpacing: 1 },
  error: { color: colors.danger },
  note: { color: colors.mute },
})
