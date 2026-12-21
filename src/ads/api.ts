import { call } from '../lib/api'

export interface AdState { left: number; daily: number; runs: number; test: boolean }

export const getAdState = () => call<AdState>('/api/music/app/ads')

/** Bêta : les pubs de test de Google n'envoient pas de rappel signé, le téléphone déclare la pub vue. */
export const claimTestReward = (custom_data: string) =>
  call<void>('/api/music/app/ads/test-reward', { method: 'POST', body: JSON.stringify({ custom_data }) })
