import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { ScrollView, StyleSheet, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { deleteAccount, type DeletionProof } from '../../lib/account'
import { ApiError } from '../../lib/api'
import { appleAvailable, appleProof } from '../../lib/apple'
import { googleAvailable, googleIdToken } from '../../lib/google'
import type { Key } from '../../lib/i18n'
import { useSession } from '../../lib/session'
import { useT } from '../../lib/usePrefs'
import { Button } from '../../ui/Button'
import { Field } from '../../ui/Field'
import { colors } from '../../ui/theme'
import { TopBar } from '../../ui/TopBar'
import { confirm } from '../../ui/dialog'

const REFUSALS: Record<string, Key> = {
  reauth_failed: 'delete.wrong',
  account_admin: 'delete.admin',
  subscription_active: 'delete.subscription',
  organization_has_members: 'delete.team',
}

function refusal(e: unknown): Key {
  if (!(e instanceof ApiError)) return 'common.error'
  if (e.status === 429) return 'delete.tooMany'
  const detail = e.body.detail
  const code = typeof detail === 'object' && detail ? (detail as { code?: string }).code : detail
  return REFUSALS[String(code)] ?? (e.status === 403 ? 'delete.wrong' : 'common.error')
}

/** Suppression du compte : mot de passe, ou connexion Google ou Apple refaite à l'instant pour un compte sans mot de
 * passe. Le compte est fermé tout de suite, ses données effacées sous quelques jours. */
export default function DeleteAccount() {
  const { t } = useT()
  const { user, signOut } = useSession()
  const [password, setPassword] = useState('')
  const [apple, setApple] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [days, setDays] = useState<number | null>(null)
  useEffect(() => { void appleAvailable().then(setApple) }, [])

  const confirmDelete = async (prove: () => Promise<DeletionProof | null>) => {
    if (await confirm({ title: t('delete.confirmTitle'), text: t('delete.confirmText'), label: t('delete.submit'), danger: true })) await remove(prove)
  }

  const remove = async (prove: () => Promise<DeletionProof | null>) => {
    setBusy(true)
    setError(null)
    try {
      const proof = await prove()
      if (!proof) return
      const out = await deleteAccount(proof)
      await signOut()
      setDays(out.purge_within_days)
    } catch (e) {
      setError(t(refusal(e)))
    } finally {
      setBusy(false)
    }
  }

  const withGoogle = async () => {
    const credential = await googleIdToken()
    return credential ? { google_credential: credential } : null
  }
  const withApple = async () => {
    const proof = await appleProof()
    return proof ? { apple: proof } : null
  }

  return (
    <SafeAreaView style={styles.screen}>
      <TopBar title={t('delete.title')} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {days !== null ? <>
          <Text style={styles.text} accessibilityLiveRegion="polite">{t('delete.done', { days })}</Text>
          <Button label={t('common.done')} onPress={() => router.replace('/')} />
        </> : <>
          <Text style={styles.text}>{t('delete.text')}</Text>
          {user?.password_login ? <>
            <Field label={t('password.current')} value={password} onChangeText={setPassword} secureTextEntry
              autoComplete="current-password" textContentType="password" />
            <Button label={t(busy ? 'common.wait' : 'delete.submit')} disabled={busy || !password}
              onPress={() => confirmDelete(async () => ({ password }))} />
          </> : <>
            <Text style={styles.small}>{t('delete.sso')}</Text>
            {googleAvailable && <Button label={t(busy ? 'common.wait' : 'delete.google')} disabled={busy}
              onPress={() => confirmDelete(withGoogle)} />}
            {apple && <Button label={t(busy ? 'common.wait' : 'delete.apple')} disabled={busy}
              onPress={() => confirmDelete(withApple)} />}
          </>}
          {error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
        </>}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20, paddingTop: 12, gap: 24 },
  content: { gap: 18, paddingBottom: 40 },
  text: { color: colors.text, fontSize: 16, lineHeight: 23 },
  small: { color: colors.mute, fontSize: 14, lineHeight: 20 },
  error: { color: colors.danger },
})
