import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { buy, holdStore, loadPlans, type Tier, type TierPlan } from '../lib/billing'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { Button } from './Button'
import { colors } from './theme'

const TIERS: Tier[] = ['player', 'creator']

/** Offres Joueur et Créateur de Google Play (mensuelle, annuelle avec essai) ; un joueur ne voit que Créateur. */
export function Offers({ tier = 'player', onDone }: { tier?: Tier; onDone?: () => void }) {
  const { user, entitlement, signIn, reload } = useSession()
  const { t } = useT()
  const tiers = entitlement.plan === 'player' ? (['creator'] as Tier[]) : TIERS
  const [shown, setShown] = useState<Tier>(tiers.includes(tier) ? tier : tiers[0])
  const [plans, setPlans] = useState<Record<Tier, TierPlan[]> | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => holdStore(), [])
  useEffect(() => {
    loadPlans(t).then(setPlans, () => setPlans({ player: [], creator: [] }))
  }, [t])

  const list = plans?.[shown] ?? []
  const plan = list.find(p => p.basePlanId === picked) ?? list[0]

  const subscribe = async () => {
    if (!plan) return
    setBusy(true)
    setMessage(null)
    try {
      if (!user && !(await signIn())) return
      const out = await buy(plan)
      await reload()
      if (out.pro || out.plan) onDone?.()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : t('common.error'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={{ gap: 10 }}>
      {tiers.length > 1 && (
        <View style={styles.tiers} accessibilityRole="tablist">
          {tiers.map(id => (
            <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: shown === id }}
              onPress={() => { setShown(id); setPicked(null) }} style={[styles.tier, shown === id && styles.tierOn]}>
              <Text style={[styles.tierText, shown === id && styles.tierTextOn]}>{t(`tier.${id}`)}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <Text style={styles.sub}>{t(`tier.${shown}Hint`)}</Text>
      {plans === null && <ActivityIndicator color={colors.accent} />}
      {plans !== null && list.length === 0 && <Text style={styles.sub}>{t('pro.unavailable')}</Text>}
      {list.map(p => (
        <Pressable key={p.basePlanId} accessibilityRole="radio" accessibilityState={{ checked: plan === p }}
          onPress={() => setPicked(p.basePlanId)} style={[styles.plan, plan === p && styles.planOn]}>
          <View>
            <Text style={styles.planName}>{p.label}</Text>
            {p.trial && <Text style={styles.trial}>{p.trial}</Text>}
          </View>
          <Text style={styles.planName}>{p.price}</Text>
        </Pressable>
      ))}
      {message && <Text style={styles.error}>{message}</Text>}
      {!!plan && (
        <Button label={t(busy ? 'common.wait' : user ? 'pro.subscribe' : 'pro.signInSubscribe')} disabled={busy} onPress={() => void subscribe()} />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  tiers: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 999, padding: 4, gap: 4 },
  tier: { flex: 1, minHeight: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  tierOn: { backgroundColor: colors.text },
  tierText: { color: colors.mute, fontSize: 14, fontWeight: '600' },
  tierTextOn: { color: colors.bg },
  sub: { color: colors.mute, fontSize: 14, lineHeight: 20 },
  plan: { minHeight: 60, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, paddingHorizontal: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  planOn: { borderWidth: 2, borderColor: colors.text },
  planName: { color: colors.strong, fontSize: 16, fontWeight: '600' },
  trial: { color: colors.free, fontSize: 13, marginTop: 2 },
  error: { color: colors.danger, textAlign: 'center' },
})
