import { router, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, FlatList, KeyboardAvoidingView, StyleSheet, Text, TextInput, View } from 'react-native'
import { Tap } from '../../ui/Tap'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ApiError } from '../../lib/api'
import { useSession } from '../../lib/session'
import { useT } from '../../lib/usePrefs'
import { handleSocialError } from '../../social/act'
import { answerRequest, conversation, sendMessage } from '../../social/api'
import type { Conversation, Message } from '../../social/types'
import { useArrived } from '../../social/useInboxCount'
import { openMoreMenu } from '../../social/ui/more'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { colors } from '../../ui/theme'
import { notify } from '../../ui/dialog'

/** Conversation avec un compte ; une demande reçue s'accepte ou se refuse avant de répondre. */
export default function Chat() {
  const { handle } = useLocalSearchParams<{ handle: string }>()
  const { t } = useT()
  const { user, signIn } = useSession()
  const [conv, setConv] = useState<Conversation | null>(null)
  const arrived = useArrived()
  const [text, setText] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => conversation(handle).then(d => setConv(c => {
    const oldest = d.messages.at(-1)?.id
    const older = c && oldest !== undefined ? c.messages.filter(m => m.id < oldest) : []
    return older.length ? { ...d, messages: [...d.messages, ...older], next_before: c!.next_before } : d
  }), () => router.back()), [handle])
  useEffect(() => {
    void (async () => { if (!user && !(await signIn())) { router.back(); return } await load() })()
  }, [user, signIn, load, arrived])

  const older = async () => {
    if (!conv?.next_before) return
    const d = await conversation(handle, conv.next_before).catch(() => null)
    if (d) setConv({ ...d, messages: [...conv.messages, ...d.messages] })
  }

  const send = async () => {
    const body = text.trim()
    if (!body) return
    setBusy(true)
    setNotice(null)
    try {
      await sendMessage(handle, body)
      setText('')
      await load()
    } catch (e) {
      if (handleSocialError(e)) return
      const code = e instanceof ApiError ? e.message : ''
      setNotice(code === 'requests_off' ? t('inbox.requestsOff', { handle }) : code === 'request_pending' ? t('inbox.pending', { handle }) : t('common.error'))
    } finally { setBusy(false) }
  }

  const answer = (yes: boolean) => answerRequest(handle, yes).then(() => (yes ? load() : router.back()), () => notify(t('common.error')))

  const bubble = ({ item }: { item: Message }) => (
    <Tap onLongPress={() => !item.mine && !item.hidden && openMoreMenu({ kind: 'message', id: item.id, handle }, () => router.back())}
      style={[styles.bubble, item.mine ? styles.mine : styles.theirs]}>
      {item.hidden ? <Text style={styles.hidden}>{t('inbox.hidden')}</Text> : (
        <>
          {!!item.body && <Text style={[styles.body, item.mine && { color: colors.bg }]}>{item.body}</Text>}
          {item.submission_id !== null && (
            <Tap accessibilityRole="link" onPress={() => router.push(`/community/${item.submission_id}`)} style={styles.song}>
              <Icon name="play" size={14} color={item.mine ? colors.bg : colors.accent} />
              <Text style={[styles.songText, item.mine && { color: colors.bg }]}>{t('inbox.openSong')}</Text>
            </Tap>
          )}
        </>
      )}
    </Tap>
  )

  if (!conv) return <SafeAreaView style={styles.screen}><BackButton /><ActivityIndicator color={colors.accent} /></SafeAreaView>
  const canWrite = conv.state === 'open' || conv.state === 'none'
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, gap: 12 }}>
        <View style={styles.top}>
          <BackButton />
          <Tap accessibilityRole="link" onPress={() => router.push(`/u/${handle}`)} style={{ flex: 1 }}>
            <Text style={styles.h1}>@{conv.with.handle}</Text>
            <Text style={styles.sub}>{conv.with.display_name}</Text>
          </Tap>
          <Tap accessibilityRole="button" accessibilityLabel={t('social.more')} hitSlop={10}
            onPress={() => openMoreMenu({ kind: 'profile', handle }, () => router.back())}>
            <Icon name="more" size={24} color={colors.mute} />
          </Tap>
        </View>
        <FlatList inverted data={conv.messages} keyExtractor={m => String(m.id)} renderItem={bubble}
          contentContainerStyle={{ gap: 6, paddingVertical: 8 }} onEndReached={() => void older()} onEndReachedThreshold={0.3} />
        {conv.state === 'incoming' && (
          <View style={styles.request}>
            <Text style={styles.text}>{t('inbox.requestText', { handle })}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button label={t('inbox.accept')} onPress={() => answer(true)} />
              <Button label={t('inbox.decline')} kind="ghost" onPress={() => answer(false)} />
            </View>
          </View>
        )}
        {conv.state === 'outgoing' && <Text style={styles.sub}>{t('inbox.pending', { handle })}</Text>}
        {conv.state === 'none' && <Text style={styles.sub}>{t('inbox.requestFirst')}</Text>}
        {notice && <Text style={styles.notice} accessibilityRole="alert">{notice}</Text>}
        {canWrite && (
          <View style={styles.compose}>
            <TextInput value={text} onChangeText={setText} placeholder={t('inbox.hint')} placeholderTextColor={colors.mute}
              multiline maxLength={1000} style={styles.input} accessibilityLabel={t('inbox.hint')} />
            <Tap accessibilityRole="button" accessibilityLabel={t('social.commentSend')} disabled={busy || !text.trim()}
              onPress={() => send()} style={[styles.send, (busy || !text.trim()) && { opacity: 0.4 }]}>
              <Icon name="send" size={18} color={colors.bg} />
            </Tap>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  h1: { color: colors.strong, fontSize: 18, fontWeight: '700' },
  sub: { color: colors.mute, fontSize: 13 },
  text: { color: colors.text, fontSize: 14, lineHeight: 20 },
  notice: { color: colors.danger, fontSize: 14 },
  bubble: { maxWidth: '80%', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, gap: 6 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.accent },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.card },
  body: { color: colors.text, fontSize: 15, lineHeight: 21 },
  hidden: { color: colors.mute, fontStyle: 'italic' },
  song: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32 },
  songText: { color: colors.accent, fontWeight: '600' },
  request: { gap: 10, padding: 12, borderRadius: 12, backgroundColor: colors.card },
  compose: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingBottom: 8 },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 22, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card,
    color: colors.text, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
})
