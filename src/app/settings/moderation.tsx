import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { API_URL } from '../../lib/config'
import { LOCALES } from '../../lib/i18n'
import { useT } from '../../lib/usePrefs'
import { appealSanction, listSanctions } from '../../social/api'
import type { Sanction } from '../../social/types'
import { Button } from '../../ui/Button'
import { colors } from '../../ui/theme'
import { TopBar } from '../../ui/TopBar'

/** Contenus du compte retirés par la modération, avec une contestation possible par contenu. */
export default function ModerationSettings() {
  const { t, lang } = useT()
  const [items, setItems] = useState<Sanction[] | null>(null)
  const [error, setError] = useState(false)
  const [open, setOpen] = useState<number | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  useFocusEffect(useCallback(() => {
    listSanctions().then(d => { setItems(d.items); setError(false) }, () => setError(true))
  }, []))

  const day = (iso: string) => new Date(iso).toLocaleDateString(LOCALES[lang], { day: 'numeric', month: 'long', year: 'numeric' })

  const send = async (s: Sanction) => {
    setBusy(true); setError(false)
    try {
      const r = await appealSanction(s.id, text.trim())
      setItems(prev => prev && prev.map(x => (x.id === s.id ? r : x)))
      setOpen(null); setText('')
    } catch { setError(true) } finally { setBusy(false) }
  }

  const content = (s: Sanction) => {
    const p = s.preview
    if (s.kind === 'image' && p.image) return <Image source={{ uri: `${API_URL}/api/music/app/images/${encodeURIComponent(p.image)}` }} style={styles.image} accessibilityLabel={p.title ?? ''} />
    if (s.kind === 'post' || s.kind === 'image') return <Text style={styles.body}>{p.title}</Text>
    if (s.kind === 'profile') return <Text style={styles.body}>@{p.handle} {p.display_name}{p.bio ? `\n${p.bio}` : ''}</Text>
    return <Text style={styles.body}>“{p.body}”</Text>
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title={t('mod.title')} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <Text style={styles.hint}>{t('mod.intro')}</Text>
          {error && <Text style={styles.error} accessibilityLiveRegion="polite">{t('common.error')}</Text>}
          {!items && !error && <ActivityIndicator color={colors.mute} />}
          {items?.length === 0 && <Text style={styles.hint}>{t('mod.empty')}</Text>}
          {items?.map(s => (
            <View key={s.id} style={styles.card}>
              <View style={styles.head}>
                <Text style={styles.kind}>{t(`mod.kind.${s.kind}`)}</Text>
                <Text style={styles.hint}>{t('mod.removed', { day: day(s.created_at) })}</Text>
              </View>
              {content(s)}
              <Text style={styles.reason}>{t('mod.reason', { motive: t(s.kind === 'post' && s.motive === 'sexual' ? 'social.motive.drawing' : `social.motive.${s.motive}`) })}</Text>
              {s.appeal_status ? (
                <View style={[styles.status, s.appeal_status === 'reversed' && styles.statusOk]}>
                  <Text style={[styles.statusText, s.appeal_status === 'reversed' && { color: colors.free }]}>{t(`mod.${s.appeal_status}`)}</Text>
                  {!!s.appeal && <Text style={styles.hint}>“{s.appeal}”</Text>}
                </View>
              ) : open === s.id ? (
                <View style={{ gap: 10 }}>
                  <TextInput value={text} onChangeText={setText} placeholder={t('mod.appealHint')} placeholderTextColor={colors.mute}
                    accessibilityLabel={t('mod.appealHint')} style={styles.input} maxLength={500} multiline autoFocus />
                  <Button label={t('mod.appealSend')} disabled={busy || text.trim().length < 3} onPress={() => void send(s)} />
                  <Button kind="ghost" label={t('social.cancel')} onPress={() => { setOpen(null); setText('') }} />
                </View>
              ) : (
                <Button kind="chip" label={t('mod.appeal')} onPress={() => { setOpen(s.id); setText('') }} style={{ alignSelf: 'flex-start' }} />
              )}
            </View>
          ))}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20, paddingTop: 12, gap: 16 },
  card: { gap: 10, padding: 16, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  kind: { color: colors.strong, fontSize: 15, fontWeight: '700' },
  body: { color: colors.text, fontSize: 15, lineHeight: 21 },
  reason: { color: colors.danger, fontSize: 13, fontWeight: '600' },
  image: { width: 120, height: 120, borderRadius: 12, backgroundColor: colors.raised },
  status: { gap: 4, padding: 12, borderRadius: 12, backgroundColor: colors.raised },
  statusOk: { borderWidth: 1, borderColor: colors.free },
  statusText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  input: { minHeight: 90, maxHeight: 160, backgroundColor: colors.raised, borderRadius: 14, borderWidth: 1, borderColor: colors.border,
    color: colors.text, fontSize: 15, padding: 12, textAlignVertical: 'top' },
  hint: { color: colors.mute, fontSize: 13, lineHeight: 18 },
  error: { color: colors.danger, fontSize: 14 },
})
