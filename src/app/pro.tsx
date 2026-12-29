import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { SheetScroll } from '../ui/SheetPanel'
import { buy, holdStore, loadPlans, OfferUnavailable, restore, type Tier, type TierPlan } from '../lib/billing'
import { APPLE_SUBSCRIPTIONS_URL, playSubscriptionsUrl, SITE_URL } from '../lib/config'
import type { Key } from '../lib/i18n'
import { isLive } from '../lib/offer'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { SheetScreen } from '../ui/SheetScreen'
import { Button } from '../ui/Button'
import { endText, useMinute } from '../ui/OfferPill'
import { colors, fonts } from '../ui/theme'
import { track } from '../telemetry'
import { adsAvailable } from '../ads/sdk'

const TIERS: Tier[] = ['player', 'creator']
const PERKS: Record<Tier, Key[]> = {
  player: ['pro.perk1', 'pro.perk6', 'pro.perk2', 'pro.perk3', 'pro.perk5', 'pro.perk4'],
  creator: ['tier.creatorPerk1', 'tier.creatorPerk2', 'tier.creatorPerk3', 'tier.creatorPerk5', 'tier.creatorPerk4'],
}
const SOURCE = { google: 'pro.manageGoogle', apple: 'pro.manageApple', web: 'pro.fromWeb', gift: 'pro.gift' } as const

/** Ce qui amène à l'abonnement, pour le titre : la fenêtre s'ouvre quand on en a besoin, jamais au lancement. */
const WHY: Record<string, Key> = {
  song: 'pro.why.song', remix: 'pro.why.remix', game: 'pro.why.game', practice: 'pro.why.practice',
  share: 'pro.why.share', import: 'pro.why.import', stats: 'pro.why.stats', midi: 'pro.why.midi', songstats: 'pro.why.songstats',
  backdrop: 'pro.why.backdrop',
}
const TIER_FOR: Record<string, Tier> = {
  remix: 'creator', import: 'creator', share: 'player', song: 'player', game: 'player', practice: 'player', stats: 'player', midi: 'creator', songstats: 'creator', backdrop: 'creator',
}

/** Abonnements Joueur et Créateur : onglets et prix en haut, avantages du niveau affiché dessous, bouton fixé en bas
 * avec le prix après l'essai ou la remise. Le niveau en cours se gère dans sa boutique ; un Créateur peut passer
 * Joueur, à la fin de sa période payée. L'offre personnelle en cours s'affiche sur son niveau, avec son échéance. */
export default function Pro() {
  const { why } = useLocalSearchParams<{ why?: string }>()
  const { user, entitlement, offer, dismissOffer, signIn, reload } = useSession()
  const { t, lang } = useT()
  const now = useMinute()
  const [offerOff, setOfferOff] = useState(false)
  const live = isLive(offer, now) && !offerOff ? offer : null
  const current: Tier | null = entitlement.plan ?? (entitlement.pro ? 'creator' : null)
  const fromStore = entitlement.source === 'google' || entitlement.source === 'apple'
  const [shown, setShown] = useState<Tier>(live?.tier ?? (why === 'share' && current === 'player' ? 'creator' : why ? TIER_FOR[why] : undefined) ?? (current ? 'creator' : 'player'))
  const [plans, setPlans] = useState<Record<Tier, TierPlan[]> | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const offerKey = live ? `${live.kind}:${live.tier}` : ''

  useEffect(() => holdStore(), [])
  useEffect(() => track('offer_view', why ? { detail: why } : undefined), [])
  useEffect(() => { if (live) { setShown(live.tier); setPicked(null) } }, [offerKey])
  useEffect(() => {
    setPlans(null)
    loadPlans(t, live ? { kind: live.kind, tier: live.tier } : null).then(setPlans, () => setPlans({ player: [], creator: [] }))
  }, [t, offerKey])

  const isCurrent = shown === current
  const buyable = !isCurrent && !(current === 'creator' && !fromStore)
  const list = buyable ? plans?.[shown] ?? [] : []
  const plan = list.find(p => p.basePlanId === picked) ?? list.find(p => p.offerId) ?? list[0]
  const offerShown = live && live.tier === shown && list.some(p => p.offerId) ? live : null
  const store = t(Platform.OS === 'ios' ? 'pro.storeApple' : 'pro.storeGoogle')

  const title = offerShown ? t(`offer.title.${offerShown.kind}`)
    : why && WHY[why] ? t(WHY[why]) : current === 'creator' ? t('pro.titlePro') : current === 'player' ? t('pro.titlePlayer') : t('pro.title')
  const cta = !user ? 'pro.signInSubscribe' : plan?.offerId ? 'offer.take'
    : current === 'creator' && shown === 'player' ? 'pro.switchPlayer'
      : current === 'player' && shown === 'creator' ? 'pro.switchCreator' : plan?.trial ? 'pro.startTrial' : 'pro.subscribe'
  const terms = plan && (plan.intro ? t('pro.thenOffer', { intro: plan.intro, price: plan.price, store })
    : plan.trial ? t('pro.thenTrial', { trial: plan.trial, price: plan.price, store }) : t('pro.then', { price: plan.price, store }))

  const run = async (task: () => Promise<unknown>) => {
    setBusy(true)
    setMessage(null)
    try { await task() } catch (e) {
      if (e instanceof OfferUnavailable) setOfferOff(true)
      setMessage(e instanceof OfferUnavailable ? t('offer.unavailable') : e instanceof Error ? e.message : t('common.error'))
    } finally { setBusy(false) }
  }
  const subscribe = () => run(async () => {
    if (!plan || (!user && !(await signIn()))) return
    const out = await buy(plan)
    await reload()
    if (out.plan) router.back()
  })
  const restorePurchases = () => run(async () => {
    if (!user && !(await signIn())) return
    await restore()
    await reload()
  })
  const manage = () => (entitlement.source === 'web' ? Linking.openURL(`${SITE_URL}/account`)
    : Linking.openURL(entitlement.source === 'apple' ? APPLE_SUBSCRIPTIONS_URL : playSubscriptionsUrl(entitlement.product_id)))

  return (
    <SheetScreen style={styles.screen}>
      <SheetScroll contentContainerStyle={{ gap: 18, paddingBottom: 8 }}>
        <View style={{ gap: 8 }}>
          <Text style={styles.h1} accessibilityRole="header">{title}</Text>
          {!offerShown && <Text style={styles.sub}>{t('pro.sub')}</Text>}
        </View>
        {offerShown && (
          <View style={styles.offer}>
            <Text style={styles.offerKicker}>{t('offer.personal')}</Text>
            <Text style={styles.offerEnd}>{endText(offerShown.ends_at, now, t, lang)}</Text>
          </View>
        )}

        <View style={styles.tiers} accessibilityRole="tablist">
          {TIERS.map(id => (
            <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: shown === id }}
              onPress={() => { setShown(id); setPicked(null) }} style={[styles.tier, shown === id && styles.tierOn]}>
              <Text style={[styles.tierText, shown === id && styles.tierTextOn]}>{t(`tier.${id}`)}</Text>
            </Pressable>
          ))}
        </View>

        {isCurrent ? (
          <View style={styles.currentCard}>
            <Text style={styles.planName}>{t('pro.current')}</Text>
            <Text style={styles.sub}>{t(SOURCE[entitlement.source ?? 'google'])}</Text>
            {entitlement.source !== 'gift' && <Button label={t('pro.manage')} kind="ghost" onPress={() => manage()} />}
          </View>
        ) : buyable && (
          <View style={{ gap: 10 }}>
            {plans === null && <ActivityIndicator color={colors.accent} />}
            {plans !== null && list.length === 0 && <Text style={styles.sub}>{t('pro.unavailable')}</Text>}
            <View style={styles.plans}>
              {list.map(p => (
                <Pressable key={p.basePlanId} accessibilityRole="radio" accessibilityState={{ checked: plan === p }}
                  onPress={() => setPicked(p.basePlanId)} style={[styles.plan, plan === p && styles.planOn]}>
                  <Text style={styles.planLabel}>{p.label}</Text>
                  <Text style={styles.planPrice}>{p.price}</Text>
                  {(p.intro || p.trial) && <Text style={styles.trial}>{p.intro ?? p.trial}</Text>}
                </Pressable>
              ))}
            </View>
            {current === 'creator' && shown === 'player' && <Text style={styles.sub}>{t('pro.downgradeHint')}</Text>}
          </View>
        )}

        <View style={{ gap: 12 }}>
          {shown === 'creator' && <Text style={styles.allOf}>{t('tier.creatorAll')}</Text>}
          {PERKS[shown].filter(p => p !== 'pro.perk6' || adsAvailable()).map(p => (
            <View key={p} style={styles.perkRow}>
              <Text style={styles.check}>✓</Text>
              <Text style={styles.perk}>{t(p)}</Text>
            </View>
          ))}
        </View>
        {message && <Text style={styles.error}>{message}</Text>}
      </SheetScroll>

      <View style={{ gap: 8 }}>
        {!!plan && (
          <>
            <Button label={t(busy ? 'common.wait' : cta)} disabled={busy} onPress={() => subscribe()} />
            {offerShown && <Button label={t('offer.noThanks')} kind="ghost" style={styles.noThanks} disabled={busy}
              onPress={() => { void dismissOffer(); router.back() }} />}
            <Text style={styles.terms}>{terms}</Text>
          </>
        )}
        <View style={styles.links}>
          <Text style={styles.link} onPress={() => restorePurchases()}>{t('pro.restore')}</Text>
          {user && <Text style={styles.link} onPress={() => router.push('/settings')}>{t('pro.accountSettings')}</Text>}
          <Text style={styles.link} onPress={() => Linking.openURL(`${SITE_URL}/legal/terms`)}>{t('pro.terms')}</Text>
          <Text style={styles.link} onPress={() => Linking.openURL(`${SITE_URL}/legal/privacy`)}>{t('pro.privacy')}</Text>
        </View>
      </View>
    </SheetScreen>
  )
}

const styles = StyleSheet.create({
  screen: { gap: 12 },
  h1: { color: colors.strong, fontSize: 32, lineHeight: 36, fontFamily: fonts.title, letterSpacing: -0.5 },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 22 },
  offer: { borderRadius: 16, borderWidth: 1, borderColor: colors.pro, padding: 14, gap: 2 },
  offerKicker: { color: colors.pro, fontSize: 13, fontWeight: '700' },
  offerEnd: { color: colors.text, fontSize: 15 },
  tiers: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 999, padding: 4, gap: 4 },
  tier: { flex: 1, minHeight: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  tierOn: { backgroundColor: colors.text },
  tierText: { color: colors.mute, fontSize: 15, fontWeight: '600' },
  tierTextOn: { color: colors.bg },
  plans: { flexDirection: 'row', gap: 10 },
  plan: { flex: 1, minHeight: 96, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 14, gap: 4 },
  planOn: { borderWidth: 2, borderColor: colors.text },
  planLabel: { color: colors.mute, fontSize: 14, fontWeight: '600' },
  planPrice: { color: colors.strong, fontSize: 18, fontWeight: '700' },
  planName: { color: colors.strong, fontSize: 16, fontWeight: '600' },
  trial: { color: colors.free, fontSize: 13 },
  currentCard: { borderRadius: 16, backgroundColor: colors.card, padding: 16, gap: 8 },
  allOf: { color: colors.strong, fontSize: 15, fontWeight: '600' },
  perkRow: { flexDirection: 'row', gap: 10 },
  check: { color: colors.free, fontSize: 15, lineHeight: 21 },
  perk: { flex: 1, color: colors.text, fontSize: 15, lineHeight: 21 },
  noThanks: { minHeight: 56, borderRadius: 28 },
  terms: { color: colors.mute, fontSize: 12, lineHeight: 17, textAlign: 'center' },
  error: { color: colors.danger, textAlign: 'center' },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 20 },
  link: { color: colors.mute, fontSize: 13, textDecorationLine: 'underline', paddingVertical: 6 },
})
