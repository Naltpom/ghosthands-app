import { useCallback, useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { getBeta, getBetaMove, type BetaMail, type BetaPlatform, type BetaSignup, type BetaStatus } from '../../admin/api'
import { PLATFORM_NAMES } from '../../admin/activity'
import { useTodo } from '../../admin/AdminGate'
import { AdminList, AdminScreen, adminStyles, Card, Segments, useAdminList, useDay } from '../../admin/ui'
import { LOCALES } from '../../lib/i18n'
import { useT } from '../../lib/usePrefs'
import { Field } from '../../ui/Field'
import { colors } from '../../ui/theme'
import { Tap } from '../../ui/Tap'

const REMIND_DAYS = 7

function useAt() {
  const { lang } = useT()
  const day = useDay()
  return (iso: string) => ({ day: day(iso), time: new Date(iso).toLocaleTimeString(LOCALES[lang], { hour: '2-digit', minute: '2-digit' }) })
}

function Mail({ m }: { m: BetaMail }) {
  const { t } = useT()
  const at = useAt()
  const [open, setOpen] = useState(false)
  return (
    <View style={{ gap: 6 }}>
      <Tap onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Text style={[adminStyles.meta, { color: colors.strong }]}>{open ? '▾' : '▸'} {t(`admin.mail.${m.kind}`, at(m.at))}</Text>
      </Tap>
      {open && (
        <View style={styles.mail}>
          <Text style={adminStyles.meta}>{t('admin.mailTo', { to: m.to })}</Text>
          <Text style={adminStyles.strong}>{m.subject}</Text>
          <Text style={adminStyles.meta} selectable>{m.text}</Text>
        </View>
      )}
    </View>
  )
}

function SignupCard({ b }: { b: BetaSignup }) {
  const { t } = useT()
  const day = useDay()
  const at = useAt()
  const remindOn = b.notified_at && !b.reminded_at && !b.connected
    ? new Date(Date.parse(b.notified_at) + REMIND_DAYS * 86400000).toISOString() : null
  return (
    <Card>
      <Text style={adminStyles.strong} numberOfLines={1}>{b.name || b.email}</Text>
      <Text style={adminStyles.meta} numberOfLines={1}>{PLATFORM_NAMES[b.platform]} · {b.play_email || b.email}</Text>
      <Text style={adminStyles.meta}>
        {t(b.status === 'invited' ? 'admin.invited' : 'admin.pending')} · {t('admin.joined', { day: day(b.created_at) })} · {b.lang.toUpperCase()}
      </Text>
      {b.connected && <Text style={[adminStyles.tag, adminStyles.tagOk]}>{t('admin.connected')}</Text>}
      {b.mails.map(m => <Mail key={m.kind} m={m} />)}
      {!!b.email_failed_at && <Text style={[adminStyles.tag, { alignSelf: 'flex-start' }]}>{t('admin.mailFailed', at(b.email_failed_at))}</Text>}
      {!b.notified_at && !b.email_failed_at && <Text style={adminStyles.meta}>{t(b.connected ? 'admin.mailNone' : 'admin.mailWaiting')}</Text>}
      {remindOn && <Text style={adminStyles.meta}>{t('admin.remindOn', { day: day(remindOn) })}</Text>}
    </Card>
  )
}

export default function Beta() {
  const { t } = useT()
  const { todo } = useTodo()
  const [status, setStatus] = useState<BetaStatus>('invited')
  const [platform, setPlatform] = useState<BetaPlatform | 'all'>('all')
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const [moveLeft, setMoveLeft] = useState(0)
  useEffect(() => { const id = setTimeout(() => setQuery(q.trim()), 350); return () => clearTimeout(id) }, [q])
  useEffect(() => { getBetaMove().then(m => setMoveLeft(m.count), () => setMoveLeft(0)) }, [])
  const load = useCallback((offset: number) =>
    getBeta({ status, platform: platform === 'all' ? undefined : platform, q: query || undefined }, offset), [status, platform, query])
  const list = useAdminList(load)
  const header = (
    <View style={{ gap: 10, paddingBottom: 4 }}>
      <Text style={adminStyles.meta}>{t('admin.betaAuto')}</Text>
      {moveLeft > 0 && <Text style={adminStyles.meta} accessibilityLiveRegion="polite">{t('admin.moveLeft', { n: moveLeft })}</Text>}
      <Segments value={status} onChange={setStatus} options={[
        { key: 'invited', label: t('admin.invited') },
        { key: 'pending', label: t('admin.pending') + (todo?.beta ? ` · ${todo.beta}` : '') },
      ]} />
      <Segments value={platform} onChange={setPlatform} options={[
        { key: 'all', label: t('admin.all') }, { key: 'android', label: 'Android' }, { key: 'ios', label: 'iPhone' },
      ]} />
      <Field label={t('admin.search')} value={q} onChangeText={setQ} />
    </View>
  )
  return (
    <AdminScreen title={t('admin.beta')}>
      <AdminList list={list} header={header} render={b => <SignupCard b={b} />} />
    </AdminScreen>
  )
}

const styles = StyleSheet.create({
  mail: { gap: 6, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.bg, padding: 12 },
})
