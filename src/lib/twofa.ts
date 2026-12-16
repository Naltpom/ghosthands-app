import { router } from 'expo-router'
import { Platform } from 'react-native'
import { ApiError, call, publicCall, saveSession, type User } from './api'
import type { CodeKind } from './twofaCode'

/** Suite d'une connexion Google ou Apple refusée faute de second facteur : un challenge à compléter dans l'app, ou
 * 'web' pour un compte protégé seulement par clé d'accès, que seule la page de connexion sait vérifier. */
export type SecondFactor = { challenge: string } | 'web'

export function secondFactorOf(e: unknown): SecondFactor | null {
  if (!(e instanceof ApiError) || e.status !== 403 || e.message !== 'two_factor_required') return null
  return typeof e.body.challenge === 'string' ? { challenge: e.body.challenge } : 'web'
}

type Session = { refresh_token: string; access_token: string; expires_in: number; user: User }

export async function verifyCode(challenge: string, code: string, kind: CodeKind): Promise<User> {
  const out = await publicCall<Session>('/api/music/app/2fa', {
    method: 'POST', body: JSON.stringify({ challenge, code, kind, platform: Platform.OS }),
  })
  await saveSession(out.refresh_token, out.access_token, out.expires_in)
  return out.user
}

let pending: { challenge: string; resolve: (user: User | null) => void } | null = null

/** Ouvre l'écran du code et attend sa fin : le compte connecté, ou null si l'écran est fermé. */
export function askCode(challenge: string): Promise<User | null> {
  pending?.resolve(null)
  return new Promise(resolve => {
    pending = { challenge, resolve }
    router.push('/twofa')
  })
}

export const pendingChallenge = () => pending?.challenge ?? null

export function finishCode(user: User | null): void {
  pending?.resolve(user)
  pending = null
}

export interface TwoFactorStatus { totp_enabled: boolean; recovery_remaining: number; enabled: boolean }

export const twoFactorStatus = () => call<TwoFactorStatus>('/api/music/app/account/2fa')
export const setupTotp = () => call<{ secret: string; otpauth_uri: string }>('/api/music/app/account/2fa/totp/setup', { method: 'POST' })
const withCode = <T>(path: string, code: string) => call<T>(path, { method: 'POST', body: JSON.stringify({ code }) })
export const enableTotp = (code: string) => withCode<{ recovery_codes: string[] }>('/api/music/app/account/2fa/totp/enable', code)
export const disableTotp = (code: string) => withCode<void>('/api/music/app/account/2fa/totp/disable', code)
export const newRecoveryCodes = (code: string) => withCode<{ recovery_codes: string[] }>('/api/music/app/account/2fa/recovery', code)
