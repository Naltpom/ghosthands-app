import { translator, type Key, type Translate } from './i18n.ts'

/** Offres personnelles : leur identifiant est le même dans Google Play (offre déterminée par le développeur) et l'App
 * Store (offre promotionnelle), et l'API ne propose qu'une offre à la fois. */
export const OFFER_KINDS = ['downgrade', 'winback', 'upgrade'] as const
export type OfferKind = typeof OFFER_KINDS[number]
const isOfferKind = (id: string | null | undefined): id is OfferKind => !!id && (OFFER_KINDS as readonly string[]).includes(id)

export interface Phase { formattedPrice: string; priceAmountMicros: string; billingPeriod: string; billingCycleCount?: number }
export interface StoreOffer {
  id?: string | null
  basePlanIdAndroid?: string | null
  offerTokenAndroid?: string | null
  displayPrice: string
  pricingPhasesAndroid?: { pricingPhaseList: Phase[] } | null
}
export interface Plan {
  basePlanId: string
  offerToken: string
  price: string
  label: string
  trial: string | null
  /** Prix réduit des premières périodes (« 4,99 €/mois pendant 3 mois ») quand le plan porte l'offre personnelle. */
  intro: string | null
  offerId: OfferKind | null
}

const LABELS: Record<string, Key> = { monthly: 'plan.monthly', yearly: 'plan.yearly' }
const PER: Record<string, Key> = { P1M: 'plan.perMonth', P1Y: 'plan.perYear' }

function phases(offer: StoreOffer): Phase[] { return offer.pricingPhasesAndroid?.pricingPhaseList ?? [] }

function length(unit: string, n: number, t: Translate): string | null {
  if (unit !== 'M' && unit !== 'Y') return null
  return t((n > 1 ? `plan.len${unit}` : `plan.len${unit}1`) as Key, { n })
}

function freeTrial(offer: StoreOffer, t: Translate): string | null {
  const free = phases(offer).find(p => p.priceAmountMicros === '0')
  const m = free && /^P(\d+)([DWMY])$/.exec(free.billingPeriod)
  if (!m) return null
  const n = Number(m[1])
  return t((n > 1 ? `plan.trial${m[2]}` : `plan.trial${m[2]}1`) as Key, { n })
}

function introOf(offer: StoreOffer, t: Translate): string | null {
  const list = phases(offer)
  const first = list[0]
  const m = first && list.length > 1 && first.priceAmountMicros !== '0' && /^P(\d+)([MY])$/.exec(first.billingPeriod)
  if (!m) return null
  const len = length(m[2], Number(m[1]) * (first.billingCycleCount || 1), t)
  return len && t('plan.intro', { price: first.formattedPrice + (PER[first.billingPeriod] ? t(PER[first.billingPeriod]) : ''), length: len })
}

const yearlyFirst = (a: Plan, b: Plan) => (a.basePlanId === 'yearly' ? -1 : b.basePlanId === 'yearly' ? 1 : 0)

/** Play ne renvoie que les offres auxquelles l'acheteur a droit : une offre d'essai présente est donc utilisable, et
 * c'est son jeton qui déclenche l'essai. Les offres personnelles, qu'il renvoie à tous, ne servent que pour `kind`,
 * l'offre en cours du compte. */
export function plansFrom(offers: StoreOffer[], t: Translate = translator('en'), kind: OfferKind | null = null): Plan[] {
  const best = new Map<string, StoreOffer>()
  const score = (o: StoreOffer) => (kind && o.id === kind ? 2 : freeTrial(o, t) ? 1 : 0)
  for (const offer of offers) {
    const id = offer.basePlanIdAndroid
    if (!id || !offer.offerTokenAndroid) continue
    if (isOfferKind(offer.id) && offer.id !== kind) continue
    const current = best.get(id)
    if (!current || score(offer) > score(current)) best.set(id, offer)
  }
  const plans = [...best].map(([basePlanId, offer]) => {
    const list = phases(offer)
    const regular = list[list.length - 1]
    const price = regular ? regular.formattedPrice + (PER[regular.billingPeriod] ? t(PER[regular.billingPeriod]) : '') : offer.displayPrice
    const personal = isOfferKind(offer.id) ? offer.id : null
    return { basePlanId, offerToken: offer.offerTokenAndroid!, price, label: LABELS[basePlanId] ? t(LABELS[basePlanId]) : basePlanId,
      trial: freeTrial(offer, t), intro: personal ? introOf(offer, t) : null, offerId: personal }
  })
  return plans.sort(yearlyFirst)
}

export interface PromoOfferIOS {
  id: string
  type: string
  displayPrice: string
  period?: { unit: string; value: number } | null
  periodCount?: number | null
}

export interface StoreProductIOS {
  id: string
  displayPrice: string
  subscriptionPeriodUnitIOS?: string | null
  introductoryPricePaymentModeIOS?: string | null
  introductoryPriceSubscriptionPeriodIOS?: string | null
  introductoryPriceNumberOfPeriodsIOS?: string | null
  subscriptionOffers?: PromoOfferIOS[] | null
}

const UNIT: Record<string, string> = { day: 'D', week: 'W', month: 'M', year: 'Y' }
const PER_UNIT: Record<string, Key> = { month: 'plan.perMonth', year: 'plan.perYear' }

function promoIntro(p: PromoOfferIOS, t: Translate): string | null {
  const unit = p.period?.unit ?? ''
  const len = length(UNIT[unit] ?? '', (p.period?.value || 1) * (p.periodCount || 1), t)
  return len && t('plan.intro', { price: p.displayPrice + (PER_UNIT[unit] ? t(PER_UNIT[unit]) : ''), length: len })
}

/** App Store : un produit par durée (`….monthly`, `….yearly`), l'essai gratuit est son offre de bienvenue. StoreKit
 * ne l'applique qu'aux comptes qui y ont droit. L'offre personnelle `kind` est l'offre promotionnelle du même nom,
 * signée par l'API à l'achat. */
export function plansFromIOS(products: StoreProductIOS[], t: Translate = translator('en'), kind: OfferKind | null = null): Plan[] {
  const plans = products.map(p => {
    const basePlanId = p.id.slice(p.id.lastIndexOf('.') + 1)
    const per = p.subscriptionPeriodUnitIOS === 'year' ? 'P1Y' : p.subscriptionPeriodUnitIOS === 'month' ? 'P1M' : ''
    const unit = UNIT[p.introductoryPriceSubscriptionPeriodIOS ?? '']
    const n = Number(p.introductoryPriceNumberOfPeriodsIOS) || 1
    const promo = kind ? p.subscriptionOffers?.find(o => o.type === 'promotional' && o.id === kind) : undefined
    const intro = promo ? promoIntro(promo, t) : null
    const trial = !intro && p.introductoryPricePaymentModeIOS === 'free-trial' && unit
      ? t((n > 1 ? `plan.trial${unit}` : `plan.trial${unit}1`) as Key, { n }) : null
    return { basePlanId, offerToken: '', price: p.displayPrice + (PER[per] ? t(PER[per]) : ''),
      label: LABELS[basePlanId] ? t(LABELS[basePlanId]) : basePlanId, trial, intro, offerId: intro ? kind : null }
  })
  return plans.sort(yearlyFirst)
}

/** Achat Google Play payé mais pas encore confirmé. */
export const needsConfirm = (p: { purchaseState: string; isAcknowledgedAndroid?: boolean | null }): boolean =>
  p.purchaseState === 'purchased' && p.isAcknowledgedAndroid === false
