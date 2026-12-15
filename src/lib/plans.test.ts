import { test } from 'node:test'
import assert from 'node:assert/strict'
import { plansFrom, plansFromIOS, type StoreOffer } from './plans.ts'

const phase = (formattedPrice: string, priceAmountMicros: string, billingPeriod: string) => ({ formattedPrice, priceAmountMicros, billingPeriod })
const monthly: StoreOffer = { basePlanIdAndroid: 'monthly', offerTokenAndroid: 'm', displayPrice: '4,99 €', pricingPhasesAndroid: { pricingPhaseList: [phase('4,99 €', '4990000', 'P1M')] } }
const yearly: StoreOffer = { basePlanIdAndroid: 'yearly', offerTokenAndroid: 'y', displayPrice: '39,99 €', pricingPhasesAndroid: { pricingPhaseList: [phase('39,99 €', '39990000', 'P1Y')] } }
const yearlyTrial: StoreOffer = { basePlanIdAndroid: 'yearly', offerTokenAndroid: 'yt', displayPrice: 'Free', pricingPhasesAndroid: { pricingPhaseList: [phase('Free', '0', 'P7D'), phase('39,99 €', '39990000', 'P1Y')] } }

test('the trial offer wins over its base plan, priced at its regular phase', () => {
  for (const offers of [[monthly, yearly, yearlyTrial], [monthly, yearlyTrial, yearly]]) {
    assert.deepEqual(plansFrom(offers), [
      { basePlanId: 'yearly', offerToken: 'yt', price: '39,99 €/year', label: 'Yearly', trial: '7 days free' },
      { basePlanId: 'monthly', offerToken: 'm', price: '4,99 €/month', label: 'Monthly', trial: null },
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
    { basePlanId: 'yearly', offerToken: '', price: '39,99 €/year', label: 'Yearly', trial: '1 week free' },
    { basePlanId: 'monthly', offerToken: '', price: '4,99 €/month', label: 'Monthly', trial: null },
  ])
})
