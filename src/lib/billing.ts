import {
  endConnection, fetchProducts, finishTransaction, getAvailablePurchases, getPendingTransactionsIOS, initConnection,
  purchaseErrorListener, purchaseUpdatedListener, requestPurchase, type Purchase,
} from 'expo-iap'
import { Platform } from 'react-native'
import { call, type Entitlement } from './api'
import { IOS_PRODUCTS, PRODUCTS } from './config'
import type { Translate } from './i18n'
import { needsConfirm, plansFrom, plansFromIOS, type OfferKind, type Plan, type StoreOffer, type StoreProductIOS } from './plans'
import { track } from '../telemetry'

export type Tier = keyof typeof PRODUCTS
export interface TierPlan extends Plan { productId: string }

const IOS = Platform.OS === 'ios'
const IDS: string[] = IOS ? [...IOS_PRODUCTS.player, ...IOS_PRODUCTS.creator] : Object.values(PRODUCTS)

/** Offres de chaque abonnement, par niveau ; un abonnement absent de la boutique n'a simplement pas d'offre. `offer` :
 * l'offre personnelle en cours du compte et le niveau qu'elle fait prendre. */
export async function loadPlans(t: Translate, offer: { kind: OfferKind; tier: Tier } | null = null): Promise<Record<Tier, TierPlan[]>> {
  const kind = (tier: Tier) => (offer?.tier === tier ? offer.kind : null)
  await initConnection()
  const products = (await fetchProducts({ skus: IDS, type: 'subs' })) ?? []
  if (IOS) {
    const of = (ids: readonly string[], tier: Tier): TierPlan[] => {
      const list = products.filter(p => ids.includes((p as { id: string }).id)) as unknown as StoreProductIOS[]
      return plansFromIOS(list, t, kind(tier)).map(plan => ({ ...plan, productId: ids.find(id => id.endsWith(`.${plan.basePlanId}`))! }))
    }
    return { player: of(IOS_PRODUCTS.player, 'player'), creator: of(IOS_PRODUCTS.creator, 'creator') }
  }
  const of = (productId: string, tier: Tier): TierPlan[] => {
    const p = products.find(x => (x as { id?: string }).id === productId) as { subscriptionOffers?: StoreOffer[] | null } | undefined
    return plansFrom(p?.subscriptionOffers ?? [], t, kind(tier)).map(plan => ({ ...plan, productId }))
  }
  return { player: of(PRODUCTS.player, 'player'), creator: of(PRODUCTS.creator, 'creator') }
}

let buying = false

async function confirm(purchase: Purchase): Promise<Entitlement> {
  const token = purchase.purchaseToken
  if (!token) throw new Error('No purchase token')
  const out = IOS
    ? await call<{ entitlement: Entitlement }>('/api/music/app/billing/apple', {
      method: 'POST', body: JSON.stringify({ signed_transaction: token }),
    })
    : await call<{ entitlement: Entitlement }>('/api/music/app/billing/google', {
      method: 'POST', body: JSON.stringify({ purchase_token: token, product_id: purchase.productId }),
    })
  await finishTransaction({ purchase, isConsumable: false }).catch(() => {})
  return out.entitlement
}

/** Abonnement Google Play en cours d'un autre niveau, que l'achat doit remplacer au lieu de s'y ajouter. */
async function replaced(productId: string): Promise<{ purchaseToken: string; oldProductId: string } | null> {
  const current = (await getAvailablePurchases().catch(() => [])) ?? []
  const other = current.find(p => IDS.includes(p.productId) && p.productId !== productId && p.purchaseToken)
  return other ? { purchaseToken: other.purchaseToken!, oldProductId: other.productId } : null
}

/** L'API n'a pas signé l'offre (clé absente, offre finie) : l'écran repasse aux prix normaux plutôt que de bloquer
 * l'achat. */
export class OfferUnavailable extends Error {}

interface SignedOfferIOS { identifier: string; keyIdentifier: string; nonce: string; signature: string; timestamp: number }

/** Achat : la boutique affiche sa feuille de paiement ; l'achat est confirmé par l'API, qui le rattache au compte.
 * Changer de niveau remplace l'abonnement : sur Google Play par le jeton de l'ancien (vers Joueur, à la fin de la période
 * payée), sur l'App Store par le groupe d'abonnements commun. Une offre personnelle App Store doit être signée par
 * l'API, qui vérifie qu'elle est en cours pour ce compte. L'achat App Store porte
 * l'`appAccountToken` du compte, qui le lie à ce compte. */
export async function buy(plan: TierPlan): Promise<Entitlement> {
  buying = true
  try { return await purchase(plan) } finally { buying = false }
}

async function purchase(plan: TierPlan): Promise<Entitlement> {
  const old = IOS ? null : await replaced(plan.productId)
  const appAccountToken = IOS ? (await call<{ apple_account_token: string }>('/api/music/app/me')).apple_account_token : null
  const withOffer = IOS && plan.offerId
    ? await call<SignedOfferIOS>('/api/music/app/billing/apple/offer', {
      method: 'POST', body: JSON.stringify({ product_id: plan.productId, with_account_token: true }),
    })
      .catch(() => { throw new OfferUnavailable() })
    : null
  return new Promise((resolve, reject) => {
    const done = purchaseUpdatedListener(purchase => {
      if (purchase.productId !== plan.productId) return
      cleanup()
      confirm(purchase).then(e => { track('purchase'); resolve(e) }, reject)
    })
    const failed = purchaseErrorListener(error => { cleanup(); reject(new Error(error.message || 'Purchase cancelled')) })
    function cleanup() { done.remove(); failed.remove() }
    requestPurchase({
      type: 'subs',
      request: IOS ? { apple: { sku: plan.productId, withOffer, appAccountToken } } : { google: {
        skus: [plan.productId],
        subscriptionOffers: [{ sku: plan.productId, offerToken: plan.offerToken }],
        ...(old && {
          purchaseToken: old.purchaseToken,
          subscriptionProductReplacementParams: { oldProductId: old.oldProductId,
            replacementMode: plan.productId === PRODUCTS.player ? 'deferred' as const : 'charge-prorated-price' as const },
        }),
      } },
    }).catch(e => { cleanup(); reject(e) })
  })
}

export async function restore(): Promise<Entitlement | null> {
  await initConnection()
  const purchases = await getAvailablePurchases()
  let last: Entitlement | null = null
  for (const p of purchases ?? []) if (IDS.includes(p.productId)) last = await confirm(p)
  return last
}

/** Achats payés que l'API n'a pas confirmés (paiement validé en différé, app fermée ou réseau coupé pendant l'achat) :
 * sans cela, Google les rembourse au bout de trois jours. Vrai si l'abonnement est à relire. */
export async function confirmPending(): Promise<boolean> {
  if (buying) return false
  const release = holdStore()
  try {
    await initConnection()
    const all: Purchase[] = IOS ? await getPendingTransactionsIOS() as Purchase[]
      : ((await getAvailablePurchases()) ?? []).filter(needsConfirm)
    const mine = all.filter(p => IDS.includes(p.productId))
    let done = false
    for (const p of mine) {
      if (buying) break
      done = await confirm(p).then(() => true, () => done)
    }
    return done
  } finally { release() }
}

let holders = 0

/** La connexion à la boutique reste ouverte tant qu'un écran d'offres est affiché (Pro, Moi). */
export function holdStore(): () => void {
  holders++
  return () => { if (--holders === 0) void endConnection().catch(() => {}) }
}
