import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { buy, holdStore, loadPlans, type Plan } from '../lib/billing'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { Button } from './Button'
import { colors } from './theme'

/** Offres de Google Play (mensuelle, annuelle avec essai) et achat ; `onPro` quand l'abonnement est actif. */
export function Offers({ onPro }: { onPro?: () => void }) {
  const { user, signIn, reload } = useSession()
  const { t } = useT()
  const [plans, setPlans] = useState<Plan[] | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => holdStore(), [])
  useEffect(() => {
    loadPlans(t).then(p => { setPlans(p); setPicked(c => c ?? p[0]?.basePlanId ?? null) }, () => setPlans([]))
  }, [t])

  const subscribe = async () => {
    setBusy(true)
    setMessage(null)
    try {
      if (!user && !(await signIn())) return
      const plan = plans?.find(p => p.basePlanId === picked)
      if (!plan) return
      const out = await buy(plan)
      await reload()
      if (out.pro) onPro?.()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : t('common.error'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={{ gap: 10 }}>
      {plans === null && <ActivityIndicator color={colors.accent} />}
      {plans?.length === 0 && <Text style={styles.sub}>{t('pro.unavailable')}</Text>}
      {plans?.map(p => (
        <Pressable key={p.basePlanId} accessibilityRole="radio" accessibilityState={{ checked: picked === p.basePlanId }}
          onPress={() => setPicked(p.basePlanId)} style={[styles.plan, picked === p.basePlanId && styles.planOn]}>
          <View>
            <Text style={styles.planName}>{p.label}</Text>
            {p.trial && <Text style={styles.trial}>{p.trial}</Text>}
          </View>
          <Text style={styles.planName}>{p.price}</Text>
        </Pressable>
      ))}
      {message && <Text style={styles.error}>{message}</Text>}
      {!!plans?.length && (
        <Button label={t(busy ? 'common.wait' : user ? 'pro.subscribe' : 'pro.signInSubscribe')} disabled={busy || !picked} onPress={() => void subscribe()} />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  sub: { color: colors.mute, fontSize: 15, lineHeight: 22 },
  plan: { minHeight: 60, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, paddingHorizontal: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  planOn: { borderWidth: 2, borderColor: colors.text },
  planName: { color: colors.strong, fontSize: 16, fontWeight: '600' },
  trial: { color: colors.free, fontSize: 13, marginTop: 2 },
  error: { color: colors.danger, textAlign: 'center' },
})
