import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { SheetScroll } from '../../ui/SheetPanel'
import { ApiError } from '../../lib/api'
import { reviewState, type Composition } from '../../lib/compose'
import { getComposition, shareLimit, submitComposition, withdrawSubmission } from '../../lib/compositions'
import { useSession } from '../../lib/session'
import { useT } from '../../lib/usePrefs'
import { SheetScreen } from '../../ui/SheetScreen'
import { Button } from '../../ui/Button'
import { SwitchRow } from '../../ui/SwitchRow'
import { colors } from '../../ui/theme'
import { levelKey } from '../../listen/Difficulty'
import { ImageField } from '../../listen/ImageField'
import { LookPicker } from '../../feed/LookPicker'
import { creatorLevels } from '../../listen/logic'

const STATUS = {
  review: ['submit.reviewTitle', 'submit.reviewText'],
  accepted: ['submit.acceptedTitle', 'submit.acceptedText'],
  removed: ['submit.removedTitle', 'submit.removedText'],
  selected: ['submit.selectedTitle', 'submit.selectedText'],
} as const

export default function Submit() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user } = useSession()
  const { t } = useT()
  const [comp, setComp] = useState<Composition | null>(null)
  const [credit, setCredit] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [level, setLevel] = useState<number | null>(null)
  const [friendsOnly, setFriendsOnly] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    getComposition(Number(id)).then(c => {
      setComp(c)
      setCredit(c.submission?.credit_name ?? user?.name ?? '')
      setLevel(c.submission?.level ?? c.level_auto)
      setFriendsOnly(!!c.submission?.friends_only)
    }, () => setMessage(t('common.songError')))
  }, [id, user?.name, t])

  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    setMessage(null)
    try { await task() } catch (e) {
      const limit = shareLimit(e)
      if (limit) router.push('/pro?why=share')
      setMessage(limit ? t('share.quota', { used: limit.used, limit: limit.limit ?? 0 })
        : t(e instanceof ApiError && e.status === 403 ? 'compose.proOnly' : 'common.error'))
    } finally { setBusy(false) }
  }

  const submit = () => run(async () => {
    const submission = await submitComposition(Number(id), credit.trim(), level ?? undefined, friendsOnly)
    setComp(c => (c ? { ...c, submission } : c))
    setAgreed(false)
  })
  const withdraw = () => run(async () => {
    await withdrawSubmission(Number(id))
    setComp(c => (c ? { ...c, submission: null } : c))
  })

  const sub = comp?.submission
  const state = sub ? reviewState(sub) : null
  const changed = !!sub && (state === 'review' || state === 'accepted') && comp!.version !== sub.version
  const canSend = !!comp && (!sub || changed)

  return (
    <SheetScreen style={styles.screen} dirty={canSend && agreed && !busy}>
      {!comp ? (message ? <Text style={styles.sub}>{message}</Text> : <ActivityIndicator color={colors.accent} />) : (
        <>
          <SheetScroll contentContainerStyle={{ gap: 22, paddingBottom: 16 }} keyboardShouldPersistTaps="handled">
            <View style={{ gap: 8 }}>
              <Text style={styles.kicker}>{t('submit.kicker')}</Text>
              <Text style={styles.h1} accessibilityRole="header">{t('submit.title')}</Text>
              <Text style={styles.sub}>{t('submit.intro', { title: comp.title })}</Text>
            </View>

            {state && (
              <View style={[styles.state, state === 'selected' && { borderColor: colors.free }]} accessibilityLiveRegion="polite">
                <Text style={[styles.stateTitle, state === 'selected' && { color: colors.free }]}>{t(STATUS[state][0])}</Text>
                <Text style={styles.stateText}>{t(STATUS[state][1])}</Text>
                {changed && <Text style={styles.stateText}>{t('submit.changed')}</Text>}
                {state === 'removed' && <Button label={t('submit.why')} kind="chip" onPress={() => router.push('/settings/moderation')} />}
                {(state === 'review' || state === 'accepted') && <Button label={t('submit.withdraw')} kind="chip" disabled={busy} onPress={() => withdraw()} />}
              </View>
            )}

            <ImageField id={comp.id} image={comp.image} onChange={image => setComp(c => (c ? { ...c, image } : c))} />
            <ImageField id={comp.id} slot="background" image={comp.background ?? null}
              onChange={background => setComp(c => (c ? { ...c, background } : c))} />
            <LookPicker id={comp.id} value={comp.backdrop ?? null} photo={comp.background ?? null}
              onChange={backdrop => setComp(c => (c ? { ...c, backdrop } : c))} />

            {canSend && (
              <>
                <View style={{ gap: 10 }}>
                  <Text style={styles.label}>{t('difficulty.label')}</Text>
                  <Text style={styles.sub}>{t('difficulty.auto', { level: t(levelKey(comp.level_auto)) })}</Text>
                  <View style={styles.levels}>
                    {creatorLevels(comp.level_auto).map(l => (
                      <Button key={l} label={t(levelKey(l))} kind={level === l ? 'chipOn' : 'chip'} onPress={() => setLevel(l)} />
                    ))}
                  </View>
                </View>
                <View style={{ gap: 10 }}>
                  <Text style={styles.label} nativeID="credit-label">{t('submit.credit')}</Text>
                  <TextInput value={credit} onChangeText={setCredit} maxLength={80} placeholder={t('submit.creditHint')} placeholderTextColor={colors.mute}
                    accessibilityLabelledBy="credit-label" style={styles.input} />
                </View>
                <SwitchRow label={t('submit.friendsOnly')} hint={t('submit.friendsOnlyHint')} value={friendsOnly} onChange={setFriendsOnly} />
                <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} onPress={() => setAgreed(!agreed)} style={styles.consent}>
                  <View style={[styles.box, agreed && styles.boxOn]}>{agreed && <Text style={styles.tick}>✓</Text>}</View>
                  <Text style={styles.consentText}>{t('submit.consent')}</Text>
                </Pressable>
              </>
            )}
            {message && <Text style={styles.error} accessibilityRole="alert">{message}</Text>}
          </SheetScroll>
          {canSend
            ? <Button label={t(busy ? 'submit.sending' : sub ? 'submit.again' : 'submit.send')} disabled={busy || !agreed || !credit.trim()} onPress={() => submit()} />
            : <Button label={t('submit.back')} kind="ghost" onPress={() => router.back()} />}
        </>
      )}
    </SheetScreen>
  )
}

const styles = StyleSheet.create({
  screen: { gap: 12 },
  kicker: { color: colors.accent, fontWeight: '700', fontSize: 13, letterSpacing: 1 },
  h1: { color: colors.strong, fontSize: 30, fontWeight: '700' },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 21 },
  levels: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  label: { color: colors.mute, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  input: { height: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, color: colors.strong,
    paddingHorizontal: 14, fontSize: 17 },
  consent: { flexDirection: 'row', gap: 14, alignItems: 'flex-start', padding: 14, borderRadius: 14, backgroundColor: colors.card },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  boxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  tick: { color: colors.bg, fontWeight: '800', fontSize: 14 },
  consentText: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 20 },
  state: { gap: 8, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  stateTitle: { color: colors.strong, fontSize: 17, fontWeight: '700' },
  stateText: { color: colors.mute, fontSize: 14, lineHeight: 20 },
  error: { color: '#FCA5A5', fontSize: 14 },
})
