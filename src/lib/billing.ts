import {
  endConnection, fetchProducts, finishTransaction, getAvailablePurchases, initConnection, purchaseErrorListener,
  purchaseUpdatedListener, requestPurchase, type Purchase,
} from 'expo-iap'
import { call, type Entitlement } from './api'
import { PRO_PRODUCT_ID } from './config'
import type { Translate } from './i18n'
import { plansFrom, type Plan, type StoreOffer } from './plans'

export type { Plan } from './plans'

export async function loadPlans(t: Translate): Promise<Plan[]> {
  await initConnection()
  const products = await fetchProducts({ skus: [PRO_PRODUCT_ID], type: 'subs' })
  return plansFrom((products ?? []).flatMap(p => (p as { subscriptionOffers?: StoreOffer[] | null }).subscriptionOffers ?? []), t)
}

async function confirm(purchase: Purchase): Promise<Entitlement> {
  const token = purchase.purchaseToken
  if (!token) throw new Error('No purchase token')
  const out = await call<{ entitlement: Entitlement }>('/api/music/app/billing/google', {
    method: 'POST', body: JSON.stringify({ purchase_token: token, product_id: purchase.productId }),
  })
  await finishTransaction({ purchase, isConsumable: false }).catch(() => {})
  return out.entitlement
}

/** Achat : Google Play affiche sa feuille de paiement ; l'achat est confirmé par l'API, qui le rattache au compte. */
export function buy(plan: Plan): Promise<Entitlement> {
  return new Promise((resolve, reject) => {
    const done = purchaseUpdatedListener(purchase => {
      if (purchase.productId !== PRO_PRODUCT_ID) return
      cleanup()
      confirm(purchase).then(resolve, reject)
    })
    const failed = purchaseErrorListener(error => { cleanup(); reject(new Error(error.message || 'Purchase cancelled')) })
    function cleanup() { done.remove(); failed.remove() }
    requestPurchase({
      type: 'subs',
      request: { google: { skus: [PRO_PRODUCT_ID], subscriptionOffers: [{ sku: PRO_PRODUCT_ID, offerToken: plan.offerToken }] } },
    }).catch(e => { cleanup(); reject(e) })
  })
}

export async function restore(): Promise<Entitlement | null> {
  await initConnection()
  const purchases = await getAvailablePurchases()
  let last: Entitlement | null = null
  for (const p of purchases ?? []) if (p.productId === PRO_PRODUCT_ID) last = await confirm(p)
  return last
}

let holders = 0

/** La connexion à Google Play reste ouverte tant qu'un écran d'offres est affiché (Pro, Moi). */
export function holdStore(): () => void {
  holders++
  return () => { if (--holders === 0) void endConnection().catch(() => {}) }
}
