import * as Clipboard from 'expo-clipboard'
import { useCallback, useEffect, useState } from 'react'
import { Text, TextInput, View, StyleSheet } from 'react-native'
import { getBeta, getBetaEmail, getPlayEmails, patchBeta, sendBetaEmail, type BetaEmail, type BetaPlatform, type BetaSignup, type BetaStatus } from '../../admin/api'
import { PLATFORM_NAMES } from '../../admin/activity'
import { useTodo } from '../../admin/AdminGate'
import { Actions, AdminList, AdminScreen, adminStyles, Card, Failed, Segments, useAct, useAdminList, useDay } from '../../admin/ui'
import { useT } from '../../lib/usePrefs'
import { Button } from '../../ui/Button'
import { Field } from '../../ui/Field'
import { colors } from '../../ui/theme'

function Email({ id, onSent }: { id: number; onSent: (at: string) => void }) {
  const { t } = useT()
  const [mail, setMail] = useState<BetaEmail | null>(null)
  const { busy, failed, run } = useAct()
  if (!mail) return <Button kind="chip" label={t('admin.email')} disabled={busy} onPress={() => run(async () => setMail(await getBetaEmail(id)))} />
  const send = () => run(async () => onSent((await sendBetaEmail(id, mail.subject, mail.text)).notified_at))
  return (
    <View style={{ gap: 10, width: '100%' }}>
      <Text style={adminStyles.meta}>{mail.to}</Text>
      <Field label={t('admin.subject')} value={mail.subject} onChangeText={subject => setMail({ ...mail, subject })} autoCapitalize="sentences" />
      <TextInput value={mail.text} onChangeText={text => setMail({ ...mail, text })} multiline accessibilityLabel={t('admin.email')}
        style={styles.text} maxLength={5000} editable={!busy} />
      <Actions>
        <Button kind="chipOn" label={t(busy ? 'common.wait' : 'admin.send')} disabled={busy || !mail.subject.trim() || !mail.text.trim()}
          onPress={() => send()} />
        <Button kind="ghost" label={t('common.cancel')} disabled={busy} onPress={() => setMail(null)} />
      </Actions>
      <Failed show={failed} />
    </View>
  )
}

const REMIND_DAYS = 7

function SignupCard({ b, update, reload }: { b: BetaSignup; update: (b: BetaSignup) => void; reload: () => Promise<void> }) {
  const { t } = useT()
  const day = useDay()
  const { refresh } = useTodo()
  const { busy, failed, run } = useAct()
  const remindOn = b.notified_at ? new Date(Date.parse(b.notified_at) + REMIND_DAYS * 86400000).toISOString() : null
  return (
    <Card>
      <Text style={adminStyles.strong} numberOfLines={1}>{b.name || b.email}</Text>
      <Text style={adminStyles.meta} numberOfLines={1}>{PLATFORM_NAMES[b.platform]} · {b.play_email || b.email}</Text>
      <Text style={adminStyles.meta}>
        {t(b.status === 'invited' ? 'admin.invited' : 'admin.pending')} · {t('admin.joined', { day: day(b.created_at) })} · {b.lang.toUpperCase()}
      </Text>
      {b.connected && <Text style={[adminStyles.tag, adminStyles.tagOk]}>{t('admin.connected')}</Text>}
      {!!b.notified_at && <Text style={adminStyles.meta}>{t('admin.emailSent', { day: day(b.notified_at) })}</Text>}
      {b.reminded_at ? <Text style={adminStyles.meta}>{t('admin.remindedOn', { day: day(b.reminded_at) })}</Text>
        : remindOn && !b.connected && <Text style={adminStyles.meta}>{t('admin.remindOn', { day: day(remindOn) })}</Text>}
      <Actions>
        {b.status === 'pending' && <Button kind="chip" label={t('admin.invite')} disabled={busy}
          onPress={() => run(async () => { update(await patchBeta(b.id, 'invited')); refresh() })} />}
        {b.can_notify && <Email id={b.id} onSent={at => { update({ ...b, notified_at: at, can_notify: false }); void reload(); refresh() }} />}
      </Actions>
      <Failed show={failed} />
    </Card>
  )
}

export default function Beta() {
  const { t } = useT()
  const { todo } = useTodo()
  const [status, setStatus] = useState<BetaStatus>('pending')
  const [platform, setPlatform] = useState<BetaPlatform | 'all'>('all')
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const { busy, run } = useAct()
  useEffect(() => { const id = setTimeout(() => setQuery(q.trim()), 350); return () => clearTimeout(id) }, [q])
  const load = useCallback((offset: number) =>
    getBeta({ status, platform: platform === 'all' ? undefined : platform, q: query || undefined }, offset), [status, platform, query])
  const list = useAdminList(load)
  const { refresh } = useTodo()
  const inviteAll = () => run(async () => {
    for (const b of list.items ?? []) await patchBeta(b.id, 'invited')
    void list.refresh()
    refresh()
  })
  const copy = async () => {
    const emails = await getPlayEmails().catch(() => null)
    if (!emails) { setNote(t('common.error')); return }
    await Clipboard.setStringAsync(emails.join(', '))
    setNote(t('admin.copied', { n: emails.length }))
  }
  const header = (
    <View style={{ gap: 10, paddingBottom: 4 }}>
      <Segments value={status} onChange={setStatus} options={[
        { key: 'pending', label: t('admin.pending') + (todo?.beta ? ` · ${todo.beta}` : '') },
        { key: 'invited', label: t('admin.invited') },
      ]} />
      <Segments value={platform} onChange={setPlatform} options={[
        { key: 'all', label: t('admin.all') }, { key: 'android', label: 'Android' }, { key: 'ios', label: 'iPhone' },
      ]} />
      <Field label={t('admin.search')} value={q} onChangeText={setQ} />
      <Actions>
        {status === 'pending' && !!list.items?.length && (
          <Button kind="chip" label={t('admin.inviteAll', { n: list.items.length })} disabled={busy} onPress={() => inviteAll()} />
        )}
        <Button kind="chip" label={t('admin.copyPlay')} onPress={() => copy()} />
      </Actions>
      {note && <Text style={adminStyles.meta} accessibilityLiveRegion="polite">{note}</Text>}
    </View>
  )
  return (
    <AdminScreen title={t('admin.beta')}>
      <AdminList list={list} header={header} render={b => <SignupCard b={b} reload={list.refresh} update={next =>
        (next.status === status ? list.replace(next) : list.drop(next.id))} />} />
    </AdminScreen>
  )
}

const styles = StyleSheet.create({
  text: { minHeight: 180, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.bg, color: colors.strong,
    padding: 14, fontSize: 15, textAlignVertical: 'top' },
})
