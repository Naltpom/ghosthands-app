import { test } from 'node:test'
import assert from 'node:assert/strict'
import { needsConfirm, plansFrom, plansFromIOS, type StoreOffer } from './plans.ts'

const phase = (formattedPrice: string, priceAmountMicros: string, billingPeriod: string) => ({ formattedPrice, priceAmountMicros, billingPeriod })
const monthly: StoreOffer = { basePlanIdAndroid: 'monthly', offerTokenAndroid: 'm', displayPrice: '4,99 €', pricingPhasesAndroid: { pricingPhaseList: [phase('4,99 €', '4990000', 'P1M')] } }
const yearly: StoreOffer = { basePlanIdAndroid: 'yearly', offerTokenAndroid: 'y', displayPrice: '39,99 €', pricingPhasesAndroid: { pricingPhaseList: [phase('39,99 €', '39990000', 'P1Y')] } }
const yearlyTrial: StoreOffer = { basePlanIdAndroid: 'yearly', offerTokenAndroid: 'yt', displayPrice: 'Free', pricingPhasesAndroid: { pricingPhaseList: [phase('Free', '0', 'P7D'), phase('39,99 €', '39990000', 'P1Y')] } }

test('the trial offer wins over its base plan, priced at its regular phase', () => {
  for (const offers of [[monthly, yearly, yearlyTrial], [monthly, yearlyTrial, yearly]]) {
    assert.deepEqual(plansFrom(offers), [
      { basePlanId: 'yearly', offerToken: 'yt', price: '39,99 €/year', label: 'Yearly', trial: '7 days free', intro: null, offerId: null },
      { basePlanId: 'monthly', offerToken: 'm', price: '4,99 €/month', label: 'Monthly', trial: null, intro: null, offerId: null },
    ])
  }
})

test('without the trial (already used), the base plan is offered', () => {
  assert.deepEqual(plansFrom([yearly]).map(p => [p.offerToken, p.trial]), [['y', null]])
})

test('offers without token or phases are handled', () => {
  assert.deepEqual(plansFrom([{ basePlanIdAndroid: 'monthly', offerTokenAndroid: null, displayPrice: 'x' }]), [])
  assert.equal(plansFrom([{ basePlanIdAndroid: 'monthly', offerTokenAndroid: 't', displayPrice: '4,99 €' }])[0].price, '4,99 €')
})

test('App Store: one product per period, the free trial is the introductory offer', () => {
  const base = 'fr.chapote.ghosthands.player'
  assert.deepEqual(plansFromIOS([
    { id: `${base}.monthly`, displayPrice: '4,99 €', subscriptionPeriodUnitIOS: 'month', introductoryPricePaymentModeIOS: 'empty' },
    { id: `${base}.yearly`, displayPrice: '39,99 €', subscriptionPeriodUnitIOS: 'year', introductoryPricePaymentModeIOS: 'free-trial',
      introductoryPriceSubscriptionPeriodIOS: 'week', introductoryPriceNumberOfPeriodsIOS: '1' },
  ]), [
    { basePlanId: 'yearly', offerToken: '', price: '39,99 €/year', label: 'Yearly', trial: '1 week free', intro: null, offerId: null },
    { basePlanId: 'monthly', offerToken: '', price: '4,99 €/month', label: 'Monthly', trial: null, intro: null, offerId: null },
  ])
})

const winback: StoreOffer = { id: 'winback', basePlanIdAndroid: 'monthly', offerTokenAndroid: 'wb', displayPrice: '2,49 €',
  pricingPhasesAndroid: { pricingPhaseList: [{ ...phase('2,49 €', '2490000', 'P1M'), billingCycleCount: 3 }, phase('4,99 €', '4990000', 'P1M')] } }
const upgrade: StoreOffer = { ...winback, id: 'upgrade', offerTokenAndroid: 'up' }

test('personal offers stay hidden unless they are the account’s current offer', () => {
  assert.deepEqual(plansFrom([monthly, winback, upgrade]).map(p => p.offerToken), ['m'])
  const [plan] = plansFrom([monthly, winback, upgrade], undefined, 'winback')
  assert.deepEqual([plan.offerToken, plan.offerId, plan.price, plan.intro], ['wb', 'winback', '4,99 €/month', '2,49 €/month for 3 months'])
  assert.deepEqual(plansFrom([monthly, yearlyTrial, winback], undefined, 'winback').map(p => [p.basePlanId, p.offerId]),
    [['yearly', null], ['monthly', 'winback']])
})

test('App Store: the personal offer is the promotional offer of the same name', () => {
  const product = { id: 'fr.chapote.ghosthands.pro.monthly', displayPrice: '9,99 €', subscriptionPeriodUnitIOS: 'month',
    introductoryPricePaymentModeIOS: 'free-trial', introductoryPriceSubscriptionPeriodIOS: 'week',
    subscriptionOffers: [{ id: 'downgrade', type: 'promotional', displayPrice: '4,99 €', period: { unit: 'month', value: 1 }, periodCount: 3 }] }
  assert.deepEqual(plansFromIOS([product]).map(p => [p.trial, p.intro, p.offerId]), [['1 week free', null, null]])
  assert.deepEqual(plansFromIOS([product], undefined, 'winback').map(p => p.offerId), [null])
  const [plan] = plansFromIOS([product], undefined, 'downgrade')
  assert.deepEqual([plan.trial, plan.intro, plan.offerId], [null, '4,99 €/month for 3 months', 'downgrade'])
})

test('only a paid, unconfirmed Google purchase is confirmed again', () => {
  assert.ok(needsConfirm({ purchaseState: 'purchased', isAcknowledgedAndroid: false }))
  assert.ok(!needsConfirm({ purchaseState: 'purchased', isAcknowledgedAndroid: true }))
  assert.ok(!needsConfirm({ purchaseState: 'pending', isAcknowledgedAndroid: false }))
  assert.ok(!needsConfirm({ purchaseState: 'purchased', isAcknowledgedAndroid: null }))
})
