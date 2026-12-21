import { router } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSeenLabel } from '../../admin/ActivityLines'
import { PLATFORM_NAMES, seen } from '../../admin/activity'
import { getMembers, type Member } from '../../admin/api'
import { matches, type MemberFilter } from '../../admin/insights'
import { usePlanLabel } from '../../admin/MemberActions'
import { MemberRow } from '../../admin/MemberRow'
import { AdminList, AdminScreen, useAdminList } from '../../admin/ui'
import type { Key } from '../../lib/i18n'
import { useT } from '../../lib/usePrefs'
import { Button } from '../../ui/Button'
import { Field } from '../../ui/Field'
import { colors } from '../../ui/theme'

const FILTERS: { key: MemberFilter; label: Key }[] = [
  { key: 'all', label: 'admin.all' }, { key: 'beta', label: 'admin.beta' }, { key: 'active', label: 'admin.filter.active' },
  { key: 'idle', label: 'admin.filter.idle' }, { key: 'blocked', label: 'admin.blocked' },
]

/** Une ligne : rôle ou bêta, plateforme de l'app (ou web), dernière visite ; l'étiquette dit le forfait. */
function useRow() {
  const { t } = useT()
  const label = useSeenLabel()
  const planLabel = usePlanLabel()
  return (m: Member, now: number) => {
    const app = m.activity.find(a => a.app === 'ghosthands' && a.platform !== 'web')
    const last = app ?? m.activity[0]
    const meta = [
      m.role === 'admin' ? t('admin.admin') : m.beta && t('admin.beta'),
      app ? PLATFORM_NAMES[app.platform] ?? app.platform : m.activity.length ? t('admin.webOnly') : null,
      last ? label(seen(last.last_seen_at, now)) : t('admin.never'),
    ].filter(Boolean).join(' · ')
    const tag = m.status === 'blocked' ? { label: t('admin.blocked'), bg: colors.danger, fg: colors.bg }
      : m.gift ? { label: planLabel(m.gift.plan), bg: m.gift.plan === 'creator' ? colors.pro : colors.accent, fg: colors.bg }
      : { label: t('admin.free'), bg: colors.line, fg: colors.mute }
    return { meta, tag, online: !!app && seen(app.last_seen_at, now).kind === 'online' }
  }
}

export default function Members() {
  const { t } = useT()
  const row = useRow()
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<MemberFilter>('all')
  const [total, setTotal] = useState<number | null>(null)
  useEffect(() => { const id = setTimeout(() => setQuery(q.trim()), 350); return () => clearTimeout(id) }, [q])
  const load = useCallback(async () => {
    const page = await getMembers(query)
    setTotal(page.total)
    return { items: page.items, next_offset: null }
  }, [query])
  const list = useAdminList(load)
  const now = Date.now()
  const shown = list.items?.filter(m => matches(m, filter, now)) ?? null
  return (
    <AdminScreen title={total === null ? t('admin.members') : `${t('admin.members')} · ${total}`}>
      <AdminList dense list={{ ...list, items: shown }} header={
        <View style={{ gap: 10, paddingBottom: 4 }}>
          <Field label={t('admin.search')} value={q} onChangeText={setQ} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            {FILTERS.map(f => <Button key={f.key} kind={filter === f.key ? 'chipOn' : 'chip'} label={t(f.label)} onPress={() => setFilter(f.key)} />)}
          </ScrollView>
          {shown && filter !== 'all' && <Text style={styles.count}>{shown.length}</Text>}
        </View>
      } render={m => {
        const r = row(m, now)
        return <MemberRow id={m.id} name={m.handle ? `@${m.handle}` : m.name || m.email} meta={r.meta} online={r.online} tag={r.tag}
          card onPress={() => router.push(`/(admin)/member/${m.id}`)} />
      }} />
    </AdminScreen>
  )
}

const styles = StyleSheet.create({
  filters: { gap: 8 },
  count: { color: colors.mute, fontSize: 13 },
})
