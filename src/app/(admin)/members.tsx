import { router } from 'expo-router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSeenLabel } from '../../admin/ActivityLines'
import { appActivity, appVersion, displayName, isOnline, PLATFORM_NAMES, seen } from '../../admin/activity'
import { getMembers, type Member } from '../../admin/api'
import { matches, sortMembers, type MemberFilter, type MemberSort, type PhoneFilter, type PlanFilter } from '../../admin/insights'
import { usePlanLabel } from '../../admin/MemberActions'
import { MemberRow } from '../../admin/MemberRow'
import { AdminList, AdminScreen, useAdminList } from '../../admin/ui'
import type { Key } from '../../lib/i18n'
import { useT } from '../../lib/usePrefs'
import { Button } from '../../ui/Button'
import { Field } from '../../ui/Field'
import { colors } from '../../ui/theme'

const FILTERS: { key: MemberFilter; label: Key }[] = [
  { key: 'all', label: 'admin.all' }, { key: 'app', label: 'admin.filter.app' }, { key: 'beta', label: 'admin.beta' },
  { key: 'idle', label: 'admin.filter.idle' }, { key: 'blocked', label: 'admin.blocked' },
]

const PLANS: { key: PlanFilter; label: Key }[] = [
  { key: 'any', label: 'admin.filter.anyPlan' }, { key: 'free', label: 'admin.free' }, { key: 'player', label: 'admin.player' },
  { key: 'creator', label: 'admin.creator' },
]

const PHONES: { key: PhoneFilter; label: Key }[] = [
  { key: 'any', label: 'admin.filter.anyPhone' }, { key: 'ios', label: 'admin.iphone' }, { key: 'android', label: 'admin.android' },
]

const SORTS: { key: MemberSort; label: Key }[] = [
  { key: 'seen', label: 'admin.sort.seen' }, { key: 'signup', label: 'admin.sort.signup' },
]

function Chips<K extends string>({ options, value, onChange }: { options: { key: K; label: Key }[]; value: K; onChange: (k: K) => void }) {
  const { t } = useT()
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
      {options.map(o => <Button key={o.key} kind={value === o.key ? 'chipOn' : 'chip'} label={t(o.label)} onPress={() => onChange(o.key)} />)}
    </ScrollView>
  )
}

/** Seule l'app mobile compte : pastille plateforme et dernière visite (plus vive si récente), sinon « jamais sur l'app ». */
function useRow() {
  const { t } = useT()
  const label = useSeenLabel()
  const planLabel = usePlanLabel()
  return (m: Member, now: number) => {
    const app = appActivity(m.activity)
    const s = app && seen(app.last_seen_at, now)
    const badge = !app || !s ? { label: t('admin.neverApp'), bg: colors.line, fg: colors.mute }
      : { label: `${PLATFORM_NAMES[app.platform] ?? app.platform} ${appVersion(m.app_versions?.[app.platform]) ?? t('admin.versionUnknown')} · ${label(s)}`,
        ...(s.kind === 'online' ? { bg: colors.free, fg: colors.bg }
          : s.kind === 'minutes' || s.kind === 'hours' ? { bg: colors.accent, fg: colors.bg } : { bg: '#1E3A52', fg: '#BAE6FD' }) }
    const tag = m.status === 'blocked' ? { label: t('admin.blocked'), bg: colors.danger, fg: colors.bg }
      : m.plan ? { label: planLabel(m.plan), bg: m.plan === 'creator' ? colors.pro : colors.accent, fg: colors.bg }
      : { label: t('admin.free'), bg: colors.line, fg: colors.mute }
    return { badge, tag, online: isOnline(app, now) }
  }
}

export default function Members() {
  const { t } = useT()
  const row = useRow()
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<MemberFilter>('all')
  const [plan, setPlan] = useState<PlanFilter>('any')
  const [phone, setPhone] = useState<PhoneFilter>('any')
  const [sort, setSort] = useState<MemberSort>('seen')
  const [total, setTotal] = useState<number | null>(null)
  useEffect(() => { const id = setTimeout(() => setQuery(q.trim()), 350); return () => clearTimeout(id) }, [q])
  const load = useCallback(async () => {
    const page = await getMembers(query)
    setTotal(page.total)
    return { items: page.items, next_offset: null }
  }, [query])
  const list = useAdminList(load)
  const now = Date.now()
  const shown = useMemo(() => list.items && sortMembers(list.items.filter(m => matches(m, filter, plan, phone, Date.now())), sort),
    [list.items, filter, plan, phone, sort])
  return (
    <AdminScreen title={total === null ? t('admin.members') : `${t('admin.members')} · ${total}`}>
      <AdminList dense list={{ ...list, items: shown }} header={
        <View style={{ gap: 10, paddingBottom: 4 }}>
          <Field label={t('admin.search')} value={q} onChangeText={setQ} />
          <Chips options={FILTERS} value={filter} onChange={setFilter} />
          <Chips options={PLANS} value={plan} onChange={setPlan} />
          <Chips options={PHONES} value={phone} onChange={setPhone} />
          <Chips options={SORTS} value={sort} onChange={setSort} />
          {shown && (filter !== 'all' || plan !== 'any' || phone !== 'any') && <Text style={styles.count}>{shown.length}</Text>}
        </View>
      } render={m => {
        const r = row(m, now)
        return <MemberRow id={m.id} name={displayName(m)} badge={r.badge} online={r.online} tag={r.tag}
          card onPress={() => router.push(`/(admin)/member/${m.id}`)} />
      }} />
    </AdminScreen>
  )
}

const styles = StyleSheet.create({
  filters: { gap: 8 },
  count: { color: colors.mute, fontSize: 13 },
})
