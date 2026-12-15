import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { buy, closeStore, loadPlans, restore, type Plan } from '../lib/billing'
import { useSession } from '../lib/session'
import { BackButton } from '../ui/BackButton'
import { Button } from '../ui/Button'
import { colors } from '../ui/theme'
import { useT } from '../lib/usePrefs'

const PERKS = ['pro.perk1', 'pro.perk2', 'pro.perk3', 'pro.perk4'] as const

const PRO_SOURCE = { google: 'pro.manageGoogle', web: 'pro.fromWeb', gift: 'pro.gift' } as const

export default function Pro() {
  const { user, entitlement, signIn, reload } = useSession()
  const { t } = useT()
  const [plans, setPlans] = useState<Plan[] | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    loadPlans(t).then(p => { setPlans(p); setPicked(p[0]?.basePlanId ?? null) }, () => setPlans([]))
    return closeStore
  }, [t])

  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    setMessage(null)
    try { await task() } catch (e) { setMessage(e instanceof Error ? e.message : t('common.error')) } finally { setBusy(false) }
  }

  const subscribe = () => run(async () => {
    if (!user && !(await signIn())) return
    const plan = plans?.find(p => p.basePlanId === picked)
    if (!plan) return
    const out = await buy(plan)
    await reload()
    if (out.pro) router.back()
  })

  return (
    <SafeAreaView style={styles.screen}>
      <View style={{ alignItems: 'flex-end' }}><BackButton label={t('common.close')} glyph="×" /></View>
      <View style={{ gap: 8 }}>
        <Text style={styles.h1} accessibilityRole="header">{t(entitlement.pro ? 'pro.titlePro' : 'pro.title')}</Text>
        <Text style={styles.sub}>{t('pro.sub')}</Text>
      </View>
      <View style={{ gap: 14 }}>
        {PERKS.map(p => <Text key={p} style={styles.perk}><Text style={{ color: colors.free }}>✓  </Text>{t(p)}</Text>)}
      </View>
      {!entitlement.pro && (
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
        </View>
      )}
      <View style={{ flex: 1 }} />
      {message && <Text style={styles.error}>{message}</Text>}
      {entitlement.pro
        ? <Text style={styles.sub}>{t(PRO_SOURCE[entitlement.source ?? 'google'])}</Text>
        : <Button label={t(busy ? 'common.wait' : user ? 'pro.subscribe' : 'pro.signInSubscribe')} disabled={busy || !picked} onPress={() => void subscribe()} />}
      <View style={styles.links}>
        <Text style={styles.link} onPress={() => void run(async () => { if (!user && !(await signIn())) return; await restore(); await reload() })}>{t('pro.restore')}</Text>
        {user
          ? <Text style={styles.link} onPress={() => router.push('/settings')}>{t('pro.accountSettings')}</Text>
          : <Text style={styles.link} onPress={() => void run(async () => { await signIn() })}>{t('common.signIn')}</Text>}
        <Text style={styles.link} onPress={() => void Linking.openURL('https://music.chapote.fr/legal/terms')}>{t('pro.terms')}</Text>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 22 },
  h1: { color: colors.strong, fontSize: 32, fontWeight: '700' },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 22 },
  perk: { color: colors.text, fontSize: 15 },
  plan: { minHeight: 60, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  planOn: { borderWidth: 2, borderColor: colors.accent },
  planName: { color: colors.strong, fontSize: 16, fontWeight: '600' },
  trial: { color: colors.free, fontSize: 13, marginTop: 2 },
  error: { color: '#FCA5A5', textAlign: 'center' },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 20 },
  link: { color: colors.mute, fontSize: 13, textDecorationLine: 'underline', paddingVertical: 8 },
})
