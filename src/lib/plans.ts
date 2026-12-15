import { translator, type Key, type Translate } from './i18n.ts'

export interface Phase { formattedPrice: string; priceAmountMicros: string; billingPeriod: string }
export interface StoreOffer {
  basePlanIdAndroid?: string | null
  offerTokenAndroid?: string | null
  displayPrice: string
  pricingPhasesAndroid?: { pricingPhaseList: Phase[] } | null
}
export interface Plan { basePlanId: string; offerToken: string; price: string; label: string; trial: string | null }

const LABELS: Record<string, Key> = { monthly: 'plan.monthly', yearly: 'plan.yearly' }
const PER: Record<string, Key> = { P1M: 'plan.perMonth', P1Y: 'plan.perYear' }

function phases(offer: StoreOffer): Phase[] { return offer.pricingPhasesAndroid?.pricingPhaseList ?? [] }

function freeTrial(offer: StoreOffer, t: Translate): string | null {
  const free = phases(offer).find(p => p.priceAmountMicros === '0')
  const m = free && /^P(\d+)([DWMY])$/.exec(free.billingPeriod)
  if (!m) return null
  const n = Number(m[1])
  return t((n > 1 ? `plan.trial${m[2]}` : `plan.trial${m[2]}1`) as Key, { n })
}

/** Play ne renvoie que les offres auxquelles l'acheteur a droit : une offre d'essai présente est donc utilisable, et c'est son jeton qui déclenche l'essai. */
export function plansFrom(offers: StoreOffer[], t: Translate = translator('en')): Plan[] {
  const best = new Map<string, StoreOffer>()
  for (const offer of offers) {
    const id = offer.basePlanIdAndroid
    if (!id || !offer.offerTokenAndroid) continue
    const current = best.get(id)
    if (!current || (!freeTrial(current, t) && freeTrial(offer, t))) best.set(id, offer)
  }
  const plans = [...best].map(([basePlanId, offer]) => {
    const list = phases(offer)
    const regular = list[list.length - 1]
    const price = regular ? regular.formattedPrice + (PER[regular.billingPeriod] ? t(PER[regular.billingPeriod]) : '') : offer.displayPrice
    return { basePlanId, offerToken: offer.offerTokenAndroid!, price, label: LABELS[basePlanId] ? t(LABELS[basePlanId]) : basePlanId, trial: freeTrial(offer, t) }
  })
  return plans.sort((a, b) => (a.basePlanId === 'yearly' ? -1 : b.basePlanId === 'yearly' ? 1 : 0))
}
