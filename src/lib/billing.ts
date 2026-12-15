import {
  endConnection, fetchProducts, finishTransaction, getAvailablePurchases, initConnection, purchaseErrorListener,
  purchaseUpdatedListener, requestPurchase, type Purchase,
} from 'expo-iap'
import { Platform } from 'react-native'
import { call, type Entitlement } from './api'
import { IOS_PRODUCTS, PRODUCTS } from './config'
import type { Translate } from './i18n'
import { plansFrom, plansFromIOS, type Plan, type StoreOffer, type StoreProductIOS } from './plans'

export type Tier = keyof typeof PRODUCTS
export interface TierPlan extends Plan { productId: string }

const IOS = Platform.OS === 'ios'
const IDS: string[] = IOS ? [...IOS_PRODUCTS.player, ...IOS_PRODUCTS.creator] : Object.values(PRODUCTS)

/** Offres de chaque abonnement, par niveau ; un abonnement absent de la boutique n'a simplement pas d'offre. */
export async function loadPlans(t: Translate): Promise<Record<Tier, TierPlan[]>> {
  await initConnection()
  const products = (await fetchProducts({ skus: IDS, type: 'subs' })) ?? []
  if (IOS) {
    const of = (ids: readonly string[]): TierPlan[] => {
      const list = products.filter(p => ids.includes((p as { id: string }).id)) as unknown as StoreProductIOS[]
      return plansFromIOS(list, t).map(plan => ({ ...plan, productId: ids.find(id => id.endsWith(`.${plan.basePlanId}`))! }))
    }
    return { player: of(IOS_PRODUCTS.player), creator: of(IOS_PRODUCTS.creator) }
  }
  const of = (productId: string): TierPlan[] => {
    const p = products.find(x => (x as { id?: string }).id === productId) as { subscriptionOffers?: StoreOffer[] | null } | undefined
    return plansFrom(p?.subscriptionOffers ?? [], t).map(plan => ({ ...plan, productId }))
  }
  return { player: of(PRODUCTS.player), creator: of(PRODUCTS.creator) }
}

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

/** Achat : la boutique affiche sa feuille de paiement ; l'achat est confirmé par l'API, qui le rattache au compte.
 * Passer de Joueur à Créateur remplace l'abonnement : sur Google Play par le jeton de l'ancien, sur l'App Store par le
 * groupe d'abonnements commun. */
export async function buy(plan: TierPlan): Promise<Entitlement> {
  const old = IOS ? null : await replaced(plan.productId)
  return new Promise((resolve, reject) => {
    const done = purchaseUpdatedListener(purchase => {
      if (purchase.productId !== plan.productId) return
      cleanup()
      confirm(purchase).then(resolve, reject)
    })
    const failed = purchaseErrorListener(error => { cleanup(); reject(new Error(error.message || 'Purchase cancelled')) })
    function cleanup() { done.remove(); failed.remove() }
    requestPurchase({
      type: 'subs',
      request: IOS ? { apple: { sku: plan.productId } } : { google: {
        skus: [plan.productId],
        subscriptionOffers: [{ sku: plan.productId, offerToken: plan.offerToken }],
        ...(old && {
          purchaseToken: old.purchaseToken,
          subscriptionProductReplacementParams: { oldProductId: old.oldProductId, replacementMode: 'charge-prorated-price' as const },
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

let holders = 0

/** La connexion à la boutique reste ouverte tant qu'un écran d'offres est affiché (Pro, Moi). */
export function holdStore(): () => void {
  holders++
  return () => { if (--holders === 0) void endConnection().catch(() => {}) }
}
