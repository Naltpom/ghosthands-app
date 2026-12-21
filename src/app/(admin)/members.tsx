import { useCallback, useEffect, useState } from 'react'
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native'
import { ActivityLines } from '../../admin/ActivityLines'
import { APP_NAMES, usesMobileApp } from '../../admin/activity'
import { getMemberModeration, getMembers, putMember, type GiftPlan, type Member, type MemberModeration } from '../../admin/api'
import { Actions, AdminList, AdminScreen, adminStyles, Card, Failed, useAct, useAdminList, useDay } from '../../admin/ui'
import { useT } from '../../lib/usePrefs'
import { Button } from '../../ui/Button'
import { Field } from '../../ui/Field'
import { colors } from '../../ui/theme'

const PLANS: (GiftPlan | null)[] = [null, 'player', 'creator']
const DAYS = [30, 90, 365, 0]

const endsIn = (days: number) => (days ? new Date(Date.now() + days * 86400000).toISOString() : null)

function MemberCard({ m, update }: { m: Member; update: (m: Member) => void }) {
  const { t } = useT()
  const day = useDay()
  const [open, setOpen] = useState(false)
  const [days, setDays] = useState(30)
  const [mod, setMod] = useState<MemberModeration | null>(null)
  useEffect(() => { if (open) getMemberModeration(m.id).then(setMod, () => {}) }, [open, m.id, m.gift])
  const { busy, failed, run } = useAct()
  const save = (body: Parameters<typeof putMember>[1]) => run(async () => update(await putMember(m.id, body)))
  const planLabel = (p: GiftPlan | null) => t(p === 'player' ? 'admin.player' : p === 'creator' ? 'admin.creator' : 'admin.giftNone')
  const blocked = m.status === 'blocked'
  const mobile = usesMobileApp(m.activity)
  const toggleBlock = () => {
    if (blocked) { void save({ status: 'active' }); return }
    Alert.alert(t('admin.block'), t('admin.blockConfirm', { name: m.name || m.email }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('admin.block'), style: 'destructive', onPress: () => void save({ status: 'blocked' }) },
    ])
  }
  return (
    <Card>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(o => !o)} style={{ gap: 4 }}>
        <Text style={adminStyles.strong} numberOfLines={1}>{m.name || m.email}{m.handle ? `  @${m.handle}` : ''}</Text>
        <Text style={adminStyles.meta} numberOfLines={1}>{m.email}</Text>
        <Text style={adminStyles.meta}>
          {m.signup_app ? t('admin.joinedVia', { day: day(m.created_at), app: APP_NAMES[m.signup_app] ?? m.signup_app }) : t('admin.joined', { day: day(m.created_at) })}
          {m.gift ? ` · ${planLabel(m.gift.plan)} ${m.gift.ends_at ? t('admin.giftUntil', { day: day(m.gift.ends_at) }) : t('admin.giftForever')}` : ''}
        </Text>
        <View style={styles.tags}>
          <Text style={[adminStyles.tag, mobile ? styles.yes : styles.no]}>{t(mobile ? 'admin.mobileYes' : 'admin.mobileNo')}</Text>
          {blocked && <Text style={adminStyles.tag}>{t('admin.blocked')}</Text>}
        </View>
        <ActivityLines activity={m.activity} />
      </Pressable>
      {open && (
        <View style={{ gap: 10 }}>
          {mod && <Text style={adminStyles.body}>
            {t('admin.plan', { plan: mod.entitlement?.plan ? planLabel(mod.entitlement.plan) : t('admin.free') })}
            {mod.entitlement?.source ? ` (${mod.entitlement.source})` : ''}{'\n'}
            {t('admin.stats', { posts: mod.counts.posts, reports: mod.counts.reports_open })}
          </Text>}
          <Text style={adminStyles.meta}>{t('admin.gift')}</Text>
          <Actions>
            {DAYS.map(d => <Button key={d} kind={days === d ? 'chipOn' : 'chip'} label={d ? t('admin.giftDays', { n: d }) : t('admin.giftNoEnd')}
              onPress={() => setDays(d)} />)}
          </Actions>
          <Actions>
            {PLANS.map(p => <Button key={p ?? 'none'} kind={(m.gift?.plan ?? null) === p ? 'chipOn' : 'chip'} label={planLabel(p)} disabled={busy}
              onPress={() => save({ gift: p ? { plan: p, ends_at: endsIn(days) } : { plan: null } })} />)}
          </Actions>
          {!m.owner && <Button kind="ghost" label={t(blocked ? 'admin.unblock' : 'admin.block')} disabled={busy} onPress={toggleBlock} />}
          <Failed show={failed} />
        </View>
      )}
    </Card>
  )
}

export default function Members() {
  const { t } = useT()
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  useEffect(() => { const id = setTimeout(() => setQuery(q.trim()), 350); return () => clearTimeout(id) }, [q])
  const load = useCallback(async () => ({ items: (await getMembers(query)).items, next_offset: null }), [query])
  const list = useAdminList(load)
  return (
    <AdminScreen title={t('admin.members')}>
      <AdminList list={list} header={<View style={{ paddingBottom: 4 }}><Field label={t('admin.search')} value={q} onChangeText={setQ} /></View>}
        render={m => <MemberCard m={m} update={list.replace} />} />
    </AdminScreen>
  )
}

const styles = StyleSheet.create({
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  yes: { backgroundColor: colors.free },
  no: { backgroundColor: colors.border, color: colors.text },
})
