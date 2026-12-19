import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { BackHandler, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ApiError } from '../lib/api'
import { useSession } from '../lib/session'
import { continueOnboarding } from '../onboarding/Gates'
import { useT } from '../lib/usePrefs'
import { handleAvailable, saveProfile } from '../social/api'
import { Button } from '../ui/Button'
import { colors, fonts } from '../ui/theme'

const HANDLE = /^[a-z0-9_.]{3,24}$/

/** Pseudo obligatoire à la connexion quand le compte n'en a pas : on ne sort qu'en le choisissant (puis l'accueil
 * guidé si besoin) ou en se déconnectant. */
export default function ChooseHandle() {
  const { t } = useT()
  const { signOut } = useSession()
  const [handle, setHandle] = useState('')
  const [free, setFree] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const clean = handle.trim().replace(/^@/, '').toLowerCase()
  const valid = HANDLE.test(clean)

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true)
    return () => sub.remove()
  }, [])

  useEffect(() => {
    setFree(null)
    if (!valid) return
    let alive = true
    const timer = setTimeout(() => { handleAvailable(clean).then(ok => { if (alive) setFree(ok) }, () => {}) }, 350)
    return () => { alive = false; clearTimeout(timer) }
  }, [clean, valid])

  const save = async () => {
    setBusy(true)
    setError(null)
    try {
      const p = await saveProfile({ handle: clean, display_name: '', bio: '', allow_requests: true, free_submission_id: null })
      await continueOnboarding(p, true, true)
    } catch (e) {
      setError(t(e instanceof ApiError && e.status === 409 ? 'profile.handleTaken' : e instanceof ApiError && e.status === 422 ? 'profile.handleInvalid' : 'common.error'))
    } finally { setBusy(false) }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={{ flex: 1, justifyContent: 'center', gap: 14 }}>
        <Text style={styles.h1} accessibilityRole="header">{t('handle.title')}</Text>
        <Text style={styles.sub}>{t('handle.sub')}</Text>
        <View style={styles.field}>
          <Text style={styles.at}>@</Text>
          <TextInput value={handle} onChangeText={setHandle} placeholder={t('handle.placeholder')} placeholderTextColor={colors.mute}
            autoCapitalize="none" autoCorrect={false} autoFocus maxLength={25} style={styles.input} accessibilityLabel={t('handle.title')}
            returnKeyType="done" onSubmitEditing={() => { if (valid && free !== false) void save() }} />
        </View>
        <Text style={[styles.hint, free === true && { color: colors.free }, free === false && { color: colors.danger }]} accessibilityLiveRegion="polite">
          {!valid ? t('handle.rules') : free === null ? ' ' : t(free ? 'handle.available' : 'handle.taken', { handle: clean })}
        </Text>
        {error && <Text style={[styles.hint, { color: colors.danger }]}>{error}</Text>}
      </View>
      <View style={{ gap: 10 }}>
        <Button label={t(busy ? 'common.wait' : 'handle.save')} disabled={busy || !valid || free === false} onPress={() => void save()} />
        <Button label={t('settings.signOut')} kind="ghost" onPress={() => { void signOut().then(() => router.back()) }} />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 16 },
  h1: { color: colors.strong, fontSize: 30, lineHeight: 34, fontFamily: fonts.title, letterSpacing: -0.5 },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 22 },
  field: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16 },
  at: { color: colors.mute, fontSize: 18, fontWeight: '600' },
  input: { flex: 1, color: colors.strong, fontSize: 18, paddingVertical: 14, paddingLeft: 4 },
  hint: { color: colors.mute, fontSize: 13, lineHeight: 18, minHeight: 18 },
})
