import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { StyleSheet, Text } from 'react-native'
import { Tap } from '../ui/Tap'
import { SheetScroll } from '../ui/SheetPanel'
import { ApiError, type User } from '../lib/api'
import { emailSignIn, finishEmail, forgotPassword, resendSignupCode, resetPassword, signUp, unverifiedToken, verifySignup } from '../lib/email'
import { emailError, emailOk, PASSWORD_MIN } from '../lib/emailForm'
import type { Key } from '../lib/i18n'
import type { SecondFactor } from '../lib/twofa'
import { totpCode } from '../lib/twofaCode'
import { useT } from '../lib/usePrefs'
import { SheetScreen } from '../ui/SheetScreen'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { colors } from '../ui/theme'
import { TopBar } from '../ui/TopBar'

type Step = 'signIn' | 'signUp' | 'verify' | 'forgot' | 'reset'

/** Connexion, inscription et mot de passe oublié par e-mail, ouvert par askEmail. Fermer l'écran annule. */
export default function EmailSignIn() {
  const { t } = useT()
  const [step, setStep] = useState<Step>('signIn')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const done = useRef(false)
  const openedAt = useRef(Date.now())

  useEffect(() => () => { if (!done.current) finishEmail(null) }, [])

  const goTo = (next: Step) => {
    setStep(next)
    setError(null)
    setCode('')
    if (next !== 'signIn') setPassword('')
  }

  const finish = (result: User | SecondFactor) => {
    done.current = true
    router.back()
    finishEmail(result)
  }

  const run = async (action: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(t(`email.${e instanceof ApiError ? emailError(e.status, e.message) : 'error'}`))
    } finally {
      setBusy(false)
    }
  }

  const digits = totpCode(code)
  const mail = email.trim()
  const strong = password.length >= PASSWORD_MIN
  const actions: Record<Step, { ready: boolean; label: Key; submit: () => Promise<void> }> = {
    signIn: { ready: emailOk(mail) && !!password, label: 'email.signIn',
      submit: async () => {
        try {
          finish(await emailSignIn(mail, password))
        } catch (e) {
          const proof = unverifiedToken(e)
          if (!proof) throw e
          setToken(proof)
          goTo('verify')
        }
      } },
    signUp: { ready: !!name.trim() && emailOk(mail) && strong, label: 'email.create',
      submit: async () => { setToken(await signUp(name.trim(), mail, password, Date.now() - openedAt.current)); goTo('verify') } },
    verify: { ready: !!digits, label: 'email.confirm',
      submit: async () => finish(await verifySignup(token, digits!)) },
    forgot: { ready: emailOk(mail), label: 'email.sendCode',
      submit: async () => { setToken(await forgotPassword(mail)); goTo('reset') } },
    reset: { ready: !!digits && strong, label: 'email.savePassword',
      submit: async () => finish(await resetPassword(token, digits!, password)) },
  }
  const current = actions[step]
  const submit = () => { if (current.ready) void run(current.submit) }

  return (
    <SheetScreen style={styles.screen}>
      <TopBar back={false} title={t(`email.${step}Title`)} />
      <SheetScroll contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {(step === 'verify' || step === 'reset' || step === 'forgot') &&
          <Text style={styles.text}>{t(step === 'forgot' ? 'email.forgotText' : 'email.codeSent', { email: mail })}</Text>}
        {step === 'signUp' &&
          <Field label={t('email.name')} value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name"
            textContentType="name" autoFocus />}
        {(step === 'signIn' || step === 'signUp' || step === 'forgot') &&
          <Field label={t('email.address')} value={email} onChangeText={setEmail} keyboardType="email-address"
            autoComplete="email" textContentType="emailAddress" autoFocus={step !== 'signUp'} />}
        {(step === 'verify' || step === 'reset') &&
          <Field label={t('email.code')} value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={7}
            textContentType="oneTimeCode" autoComplete="one-time-code" autoFocus />}
        {(step === 'signIn' || step === 'signUp' || step === 'reset') &&
          <Field label={t(step === 'signIn' ? 'email.password' : 'email.newPassword')} value={password}
            onChangeText={setPassword} secureTextEntry
            autoComplete={step === 'signIn' ? 'current-password' : 'new-password'}
            textContentType={step === 'signIn' ? 'password' : 'newPassword'}
            hint={step === 'signIn' ? undefined : t('password.newHint')} onSubmitEditing={submit} />}
        {error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
        <Button label={t(busy ? 'common.wait' : current.label)} disabled={busy || !current.ready} onPress={submit} />
        {step === 'signIn' && <>
          <Link label={t('email.forgotLink')} onPress={() => goTo('forgot')} />
          <Link label={t('email.noAccount')} onPress={() => goTo('signUp')} />
        </>}
        {(step === 'verify' || step === 'reset') && <Link label={t('email.resend')} onPress={() => run(async () => {
          setToken(await (step === 'verify' ? resendSignupCode(mail) : forgotPassword(mail)))
          setCode('')
          setError(t('email.resent'))
        })} />}
        {step !== 'signIn' && <Link label={t('email.backToSignIn')} onPress={() => goTo('signIn')} />}
      </SheetScroll>
    </SheetScreen>
  )
}

function Link({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Tap accessibilityRole="button" onPress={onPress} hitSlop={8}>
      <Text style={styles.link}>{label}</Text>
    </Tap>
  )
}

const styles = StyleSheet.create({
  screen: { gap: 24 },
  content: { gap: 18, paddingBottom: 40 },
  text: { color: colors.text, fontSize: 16, lineHeight: 23 },
  link: { color: colors.accent, fontSize: 15, textAlign: 'center', paddingVertical: 8 },
  error: { color: colors.danger },
})
