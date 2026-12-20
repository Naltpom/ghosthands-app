import { Text } from 'react-native'
import { getReports, resolveReport, type Report } from '../../admin/api'
import { useTodo } from '../../admin/AdminGate'
import { Preview } from '../../admin/Preview'
import { Actions, AdminList, AdminScreen, adminStyles, Card, Failed, useAct, useAdminList, useDay } from '../../admin/ui'
import { useT } from '../../lib/usePrefs'
import { Button } from '../../ui/Button'

function ReportCard({ r, done }: { r: Report; done: (hidden: boolean) => void }) {
  const { t } = useT()
  const day = useDay()
  const { busy, failed, run } = useAct()
  const act = (action: 'hide' | 'dismiss') => run(async () => { await resolveReport(r.id, action); done(action === 'hide') })
  return (
    <Card>
      <Text style={adminStyles.meta}>
        {t(`mod.kind.${r.kind}`)}{r.author ? ` · ${t('admin.by', { handle: r.author })}` : ''} · {day(r.created_at)}
      </Text>
      <Preview kind={r.kind} p={r.target} />
      <Text style={adminStyles.body}>{t(`social.motive.${r.motive}`)}{r.reason ? ` : ${r.reason}` : ''}</Text>
      {!!r.reporter && <Text style={adminStyles.meta}>{t('admin.reportedBy', { handle: r.reporter })}</Text>}
      <Actions>
        <Button kind="chip" label={t('admin.hide')} disabled={busy} onPress={() => void act('hide')} />
        <Button kind="chip" label={t('admin.dismiss')} disabled={busy} onPress={() => void act('dismiss')} />
      </Actions>
      <Failed show={failed} />
    </Card>
  )
}

export default function Reports() {
  const { t } = useT()
  const { refresh } = useTodo()
  const list = useAdminList(getReports)
  return (
    <AdminScreen title={t('admin.reports')}>
      <AdminList list={list} render={r => <ReportCard r={r} done={hidden => {
        if (hidden) void list.refresh()
        else list.drop(r.id)
        refresh()
      }} />} />
    </AdminScreen>
  )
}
