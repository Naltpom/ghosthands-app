import { useState } from 'react'
import { Alert, Text, View } from 'react-native'
import { useT } from '../lib/usePrefs'
import { Button } from '../ui/Button'
import { putMember, type GiftPlan, type Member } from './api'
import { Actions, adminStyles, Failed, Section, useAct, useDay } from './ui'

const PLANS: (GiftPlan | null)[] = [null, 'player', 'creator']
const DAYS = [30, 90, 365, 0]

const endsIn = (days: number) => (days ? new Date(Date.now() + days * 86400000).toISOString() : null)

export function usePlanLabel() {
  const { t } = useT()
  return (p: GiftPlan | null) => t(p === 'player' ? 'admin.player' : p === 'creator' ? 'admin.creator' : 'admin.giftNone')
}

/** Forfait offert (durée puis forfait) et blocage du compte. */
export function MemberActions({ m, update }: { m: Member; update: (m: Member) => void }) {
  const { t } = useT()
  const day = useDay()
  const planLabel = usePlanLabel()
  const [days, setDays] = useState(30)
  const { busy, failed, run } = useAct()
  const save = (body: Parameters<typeof putMember>[1]) => run(async () => update(await putMember(m.id, body)))
  const blocked = m.status === 'blocked'
  const toggleBlock = () => {
    if (blocked) { void save({ status: 'active' }); return }
    Alert.alert(t('admin.block'), t('admin.blockConfirm', { name: m.name || m.email }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('admin.block'), style: 'destructive', onPress: () => void save({ status: 'blocked' }) },
    ])
  }
  return (
    <Section title={t('admin.gift')}>
      {m.gift && <Text style={adminStyles.meta}>
        {planLabel(m.gift.plan)} {m.gift.ends_at ? t('admin.giftUntil', { day: day(m.gift.ends_at) }) : t('admin.giftForever')}
      </Text>}
      <Actions>
        {DAYS.map(d => <Button key={d} kind={days === d ? 'chipOn' : 'chip'} label={d ? t('admin.giftDays', { n: d }) : t('admin.giftNoEnd')}
          onPress={() => setDays(d)} />)}
      </Actions>
      <Actions>
        {PLANS.map(p => <Button key={p ?? 'none'} kind={(m.gift?.plan ?? null) === p ? 'chipOn' : 'chip'} label={planLabel(p)} disabled={busy}
          onPress={() => save({ gift: p ? { plan: p, ends_at: endsIn(days) } : { plan: null } })} />)}
      </Actions>
      {!m.owner && <View><Button kind="ghost" label={t(blocked ? 'admin.unblock' : 'admin.block')} disabled={busy} onPress={toggleBlock} /></View>}
      <Failed show={failed} />
    </Section>
  )
}
