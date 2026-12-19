import { call } from '../lib/api'

export interface Referral {
  code: string | null
  invited: number
  rewarded: number
  referred_by: string | null
  can_redeem: boolean
  reward_days: number
}

export const getReferral = () => call<Referral>('/api/music/app/referral')

export const redeemCode = (code: string) =>
  call<Referral>('/api/music/app/referral', { method: 'POST', body: JSON.stringify({ code: code.trim() }) })
