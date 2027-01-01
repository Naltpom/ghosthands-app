import { router, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import { displayName, seen } from '../../admin/activity'
import { useSeenLabel } from '../../admin/ActivityLines'
import { useTodo } from '../../admin/AdminGate'
import { Actions, AdminList, AdminScreen, adminStyles, Card, Failed, Segments, useAct, useAdminList, useDay } from '../../admin/ui'
import { useScreenLabel } from '../../admin/useScreenLabel'
import { answerFeedback, capturePath, listFeedback, ratingAverages, STATUSES, type AdminFeedback, type Status } from '../../feedback/api'
import { QUESTIONS } from '../../feedback/model'
import { Conversation, Stars, TextArea } from '../../feedback/ui'
import { authHeaders } from '../../lib/api'
import { API_URL } from '../../lib/config'
import { useT } from '../../lib/usePrefs'
import { Button } from '../../ui/Button'
import { KeyboardRoom } from '../../ui/KeyboardRoom'
import { Tap } from '../../ui/Tap'
import { colors } from '../../ui/theme'

const TAG = { bug: colors.danger, idea: colors.accent, other: colors.mute, rating: colors.streak }

function Capture({ id }: { id: number }) {
  const { t } = useT()
  const [headers, setHeaders] = useState<Record<string, string> | null>(null)
  const [large, setLarge] = useState(false)
  useEffect(() => { void authHeaders().then(setHeaders) }, [])
  if (!headers) return null
  return (
    <Tap accessibilityRole="imagebutton" accessibilityLabel={t('admin.feedback.capture')} onPress={() => setLarge(l => !l)}>
      <Image source={{ uri: `${API_URL}${capturePath(id)}`, headers }} resizeMode="contain" style={large ? styles.large : styles.thumb} />
    </Tap>
  )
}

function FeedbackCard({ f, onAnswer }: { f: AdminFeedback; onAnswer: (f: AdminFeedback) => void }) {
  const { t } = useT()
  const day = useDay()
  const screenLabel = useScreenLabel()
  const seenLabel = useSeenLabel()
  const last = f.last_seen_at ? seen(f.last_seen_at, Date.now()) : null
  const { busy, failed, run } = useAct()
  const [reply, setReply] = useState<string | null>(null)
  const act = (body: { status?: Status; reply?: string }) => run(async () => {
    const next = await answerFeedback(f.id, body)
    setReply(null)
    onAnswer(next)
  })
  const meta = [day(f.created_at), f.version, f.device, f.screen && t('admin.feedback.screen', { name: screenLabel(f.screen) }), f.song]
  return (
    <Card>
      <View style={styles.line}>
        <Tap accessibilityRole="link" hitSlop={8} style={styles.author} onPress={() => router.push(`/(admin)/member/${f.user_id}`)}>
          <Text style={[adminStyles.strong, { flexShrink: 1 }]} numberOfLines={1}>{displayName(f)}</Text>
          {last && <Text style={[adminStyles.meta, last.kind === 'online' && styles.online]}>{seenLabel(last)}</Text>}
        </Tap>
        <Text style={[adminStyles.tag, { backgroundColor: TAG[f.kind] }]}>{t(`feedback.${f.kind}`)}</Text>
      </View>
      {!!f.body && <Text style={adminStyles.body} selectable>{f.body}</Text>}
      {QUESTIONS.map(q => {
        const n = f.ratings?.[q]
        return n ? <View key={q} style={styles.line}><Text style={adminStyles.meta}>{t(`feedback.q.${q}`)}</Text><Stars value={n} /></View> : null
      })}
      <Text style={adminStyles.meta}>{meta.filter(Boolean).join(' · ')}</Text>
      {f.image && <Capture id={f.id} />}
      <Conversation messages={f.messages} team={t('feedback.you')} author={displayName(f)} />
      {reply === null ? (
        <Actions>
          <Button kind="chip" label={t('feedback.reply')} disabled={busy} onPress={() => setReply('')} />
          {STATUSES.filter(s => s !== f.status && s !== 'new').map(s => (
            <Button key={s} kind="chip" label={t(`feedback.${s}`)} disabled={busy} onPress={() => act({ status: s })} />
          ))}
        </Actions>
      ) : (
        <>
          <TextArea label={t('admin.feedback.replyHint')} value={reply} onChangeText={setReply} autoFocus />
          <Actions>
            <Button kind="chipOn" label={t('feedback.send')} disabled={busy || !reply.trim()} onPress={() => act({ reply })} />
            {f.status !== 'done' && <Button kind="chip" label={t('admin.feedback.replyDone')} disabled={busy || !reply.trim()}
              onPress={() => act({ reply, status: 'done' })} />}
            <Button kind="ghost" label={t('common.cancel')} onPress={() => setReply(null)} />
          </Actions>
        </>
      )}
      <Failed show={failed} />
    </Card>
  )
}

/** Avis des testeurs, par statut ; répondre ou régler un bug prévient l'auteur. */
export default function Feedbacks() {
  const { t } = useT()
  const { refresh } = useTodo()
  const [status, setStatus] = useState<Status>('new')
  const [average, setAverage] = useState<Awaited<ReturnType<typeof ratingAverages>> | null>(null)
  const list = useAdminList(useCallback((offset: number) => listFeedback(status, offset), [status]))
  useEffect(() => { ratingAverages().then(setAverage, () => {}) }, [list.items])
  const reload = useRef(() => {})
  reload.current = () => { void list.refresh(); refresh() }
  const opened = useRef(false)
  useFocusEffect(useCallback(() => {
    if (opened.current) reload.current()
    opened.current = true
  }, []))
  const score = (n?: number | null) => (n == null ? '–' : `${n}/5`)

  return (
    <KeyboardRoom><AdminScreen title={t('admin.feedback')}>
      <AdminList list={list} header={(
        <View style={styles.header}>
          <Segments value={status} options={STATUSES.map(key => ({ key, label: t(`admin.feedback.${key}`) }))} onChange={setStatus} />
          {!!average?.count && <Text style={adminStyles.meta}>{t('admin.feedback.average', { n: average.count,
            overall: score(average.overall), ease: score(average.ease), sound: score(average.sound) })}</Text>}
        </View>
      )} render={f => <FeedbackCard f={f} onAnswer={next => {
        if (next.status === status) list.replace(next)
        else list.drop(f.id)
        refresh()
      }} />} />
    </AdminScreen></KeyboardRoom>
  )
}

const styles = StyleSheet.create({
  header: { gap: 10, paddingBottom: 12 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  author: { flexDirection: 'row', alignItems: 'baseline', gap: 8, flexShrink: 1 },
  online: { color: colors.free, fontWeight: '700' },
  thumb: { width: 90, height: 160, borderRadius: 12, backgroundColor: colors.line },
  large: { width: '100%', aspectRatio: 9 / 19, borderRadius: 12, backgroundColor: colors.line },
})
