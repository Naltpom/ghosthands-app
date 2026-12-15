import { router } from 'expo-router'
import { useEffect, useState, type ReactNode } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ApiError } from '../lib/api'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { listBlocks, listPosts, myProfile, saveProfile, unblock } from '../social/api'
import type { Author, Post } from '../social/types'
import { BackButton } from '../ui/BackButton'
import { Button } from '../ui/Button'
import { colors } from '../ui/theme'

const HANDLE = /^[a-z0-9_.]{3,24}$/

/** Son profil : @pseudo, nom, bio, demandes de message, morceau ouvert à tous, comptes bloqués. */
export default function EditProfile() {
  const { t } = useT()
  const { user, signIn } = useSession()
  const [ready, setReady] = useState(false)
  const [handle, setHandle] = useState('')
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [requests, setRequests] = useState(true)
  const [free, setFree] = useState<number | null>(null)
  const [songs, setSongs] = useState<Post[]>([])
  const [blocked, setBlocked] = useState<Author[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void (async () => {
      if (!user && !(await signIn())) { router.back(); return }
      const p = await myProfile().catch(() => null)
      if (p) {
        setHandle(p.handle); setName(p.display_name === p.handle ? '' : p.display_name); setBio(p.bio)
        setRequests(p.allow_requests); setFree(p.free_submission_id)
        listPosts({ sort: 'new', author: p.handle }).then(d => setSongs(d.items.filter(x => x.mine)), () => {})
      }
      listBlocks().then(setBlocked, () => {})
      setReady(true)
    })()
  }, [user, signIn])

  const clean = handle.trim().replace(/^@/, '').toLowerCase()
  const save = async () => {
    if (!HANDLE.test(clean)) { setMessage(t('profile.handleInvalid')); return }
    setBusy(true)
    setMessage(null)
    try {
      await saveProfile({ handle: clean, display_name: name, bio, allow_requests: requests, free_submission_id: free })
      setMessage(t('profile.saved'))
    } catch (e) {
      setMessage(t(e instanceof ApiError && e.status === 409 ? 'profile.handleTaken' : e instanceof ApiError && e.status === 422 ? 'profile.handleInvalid' : 'common.error'))
    } finally { setBusy(false) }
  }

  if (!ready) return <SafeAreaView style={styles.screen}><BackButton /><ActivityIndicator color={colors.accent} /></SafeAreaView>
  return (
    <SafeAreaView style={styles.screen}>
      <BackButton />
      <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <Text style={styles.h1} accessibilityRole="header">{t('profile.title')}</Text>
        <Text style={styles.sub}>{t('profile.intro')}</Text>
        <Field label={t('profile.handle')}>
          <TextInput value={handle} onChangeText={setHandle} placeholder={t('profile.handleHint')} placeholderTextColor={colors.mute}
            autoCapitalize="none" autoCorrect={false} maxLength={25} style={styles.input} accessibilityLabel={t('profile.handle')} />
        </Field>
        <Field label={t('profile.name')}>
          <TextInput value={name} onChangeText={setName} maxLength={40} style={styles.input} accessibilityLabel={t('profile.name')} />
        </Field>
        <Field label={t('profile.bio')}>
          <TextInput value={bio} onChangeText={setBio} maxLength={160} multiline style={[styles.input, { minHeight: 80 }]} accessibilityLabel={t('profile.bio')} />
        </Field>
        <View style={styles.switchRow}>
          <Text style={[styles.text, { flex: 1 }]}>{t('profile.requests')}</Text>
          <Switch value={requests} onValueChange={setRequests} accessibilityLabel={t('profile.requests')} />
        </View>
        {songs.length > 1 && (
          <Field label={t('profile.free')}>
            <Text style={styles.sub}>{t('profile.freeHint')}</Text>
            <View style={styles.chips}>
              <Button label={t('profile.freeOldest')} kind={free === null ? 'chipOn' : 'chip'} onPress={() => setFree(null)} />
              {songs.map(s => <Button key={s.id} label={s.title} kind={free === s.id ? 'chipOn' : 'chip'} onPress={() => setFree(s.id)} />)}
            </View>
          </Field>
        )}
        {message && <Text style={styles.text} accessibilityRole="alert">{message}</Text>}
        <Button label={busy ? t('common.wait') : t('profile.save')} disabled={busy} onPress={() => void save()} />
        {blocked.length > 0 && (
          <Field label={t('social.blocked')}>
            {blocked.map(b => (
              <View key={b.handle} style={styles.switchRow}>
                <Text style={[styles.text, { flex: 1 }]}>@{b.handle}</Text>
                <Pressable accessibilityRole="button" hitSlop={8}
                  onPress={() => unblock(b.handle).then(() => setBlocked(l => l.filter(x => x.handle !== b.handle)), () => {})}>
                  <Text style={styles.link}>{t('social.unblock')}</Text>
                </Pressable>
              </View>
            ))}
          </Field>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <View style={{ gap: 6 }}><Text style={styles.label}>{label}</Text>{children}</View>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 12 },
  h1: { color: colors.strong, fontSize: 28, fontWeight: '700' },
  sub: { color: colors.mute, fontSize: 14, lineHeight: 20 },
  label: { color: colors.mute, fontSize: 13, fontWeight: '600' },
  text: { color: colors.text, fontSize: 15 },
  link: { color: colors.accent, textDecorationLine: 'underline' },
  input: { minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, color: colors.text, paddingHorizontal: 14, fontSize: 15 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
})
