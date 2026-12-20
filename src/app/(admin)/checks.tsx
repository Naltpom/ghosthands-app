import { router } from 'expo-router'
import { useState, type ReactElement } from 'react'
import { Image, Text } from 'react-native'
import { decideAppeal, getAppeals, getChecks, postCheck, type Appeal, type Check } from '../../admin/api'
import { useTodo } from '../../admin/AdminGate'
import { imageUri, Preview } from '../../admin/Preview'
import { Actions, AdminList, AdminScreen, adminStyles, Card, Failed, RemoveWith, Segments, useAct, useAdminList, useDay } from '../../admin/ui'
import { useT } from '../../lib/usePrefs'
import { Button } from '../../ui/Button'
import { GroovePreview } from '../../ui/GroovePreview'

function CheckCard({ c, done }: { c: Check; done: () => void }) {
  const { t } = useT()
  const { busy, failed, run } = useAct()
  const act = (action: 'ok' | 'hide_post' | 'hide_image', motive?: Parameters<typeof postCheck>[2]) =>
    run(async () => { await postCheck(c.id, action, motive); done() })
  const g = c.current
  return (
    <Card>
      <Text style={adminStyles.strong}>{g.title}</Text>
      <Text style={adminStyles.meta}>
        {c.author ? t('admin.by', { handle: c.author }) : c.credit_name} · {g.bpm} BPM · ♥ {c.votes}
      </Text>
      {c.late && <Text style={adminStyles.tag}>{t('admin.late')}</Text>}
      {c.changed && <Text style={adminStyles.meta}>{t('admin.changed')}</Text>}
      {!!g.image && <Image source={{ uri: imageUri(g.image) }} style={adminStyles.image} accessibilityLabel={g.title} />}
      <GroovePreview g={g} />
      <Actions>
        <Button kind="chip" label={t('admin.listen')} onPress={() => router.push(`/play/${c.id}?source=community`)} />
        <Button kind="chipOn" label={t('admin.ok')} disabled={busy} onPress={() => void act('ok')} />
        <RemoveWith kind="post" label={t('admin.hide')} disabled={busy} onPick={m => void act('hide_post', m)} />
        {!!g.image && <RemoveWith kind="image" label={t('admin.hideImage')} disabled={busy} onPick={m => void act('hide_image', m)} />}
      </Actions>
      <Failed show={failed} />
    </Card>
  )
}

function AppealCard({ a, done }: { a: Appeal; done: () => void }) {
  const { t } = useT()
  const day = useDay()
  const { busy, failed, run } = useAct()
  const act = (action: 'uphold' | 'reverse') => run(async () => { await decideAppeal(a.id, action); done() })
  return (
    <Card>
      <Text style={adminStyles.meta}>
        {t(`mod.kind.${a.kind}`)}{a.author ? ` · ${t('admin.by', { handle: a.author })}` : ''} · {day(a.appeal_at)}
      </Text>
      <Preview kind={a.kind} p={a.preview} />
      <Text style={adminStyles.meta}>{t(`social.motive.${a.motive}`)}</Text>
      <Text style={adminStyles.body}>“{a.appeal}”</Text>
      <Actions>
        <Button kind="chip" label={t('admin.uphold')} disabled={busy} onPress={() => void act('uphold')} />
        <Button kind="chipOn" label={t('admin.reverse')} disabled={busy} onPress={() => void act('reverse')} />
      </Actions>
      <Failed show={failed} />
    </Card>
  )
}

function Queue({ header }: { header: ReactElement }) {
  const { refresh } = useTodo()
  const list = useAdminList(getChecks)
  return <AdminList list={list} header={header} render={c => <CheckCard c={c} done={() => { list.drop(c.id); refresh() }} />} />
}

function Appeals({ header }: { header: ReactElement }) {
  const { refresh } = useTodo()
  const list = useAdminList(getAppeals)
  return <AdminList list={list} header={header} render={a => <AppealCard a={a} done={() => { list.drop(a.id); refresh() }} />} />
}

export default function Checks() {
  const { t } = useT()
  const { todo } = useTodo()
  const [tab, setTab] = useState<'queue' | 'appeals'>('queue')
  const count = (n?: number) => (n ? ` · ${n}` : '')
  const header = (
    <Segments value={tab} onChange={setTab} options={[
      { key: 'queue', label: t('admin.queue') + count(todo?.checks) },
      { key: 'appeals', label: t('admin.appeals') + count(todo?.appeals) },
    ]} />
  )
  return <AdminScreen title={t('admin.checks')}>{tab === 'queue' ? <Queue header={header} /> : <Appeals header={header} />}</AdminScreen>
}
