import { router } from 'expo-router'
import { Platform } from 'react-native'
import { ApiError, publicCall, saveSession, type User } from './api'
import { secondFactorOf, type SecondFactor } from './twofa'

type Session = { refresh_token: string; access_token: string; expires_in: number; user: User }

/** POST qui ouvre la session de l'appareil ; un compte à second facteur rend SecondFactor au lieu de lever. */
async function open(path: string, body: Record<string, unknown>): Promise<User | SecondFactor> {
  try {
    const out = await publicCall<Session>(path, { method: 'POST', body: JSON.stringify({ ...body, platform: Platform.OS }) })
    await saveSession(out.refresh_token, out.access_token, out.expires_in)
    return out.user
  } catch (e) {
    const next = secondFactorOf(e)
    if (next) return next
    throw e
  }
}

const post = <T>(path: string, body: Record<string, unknown>) =>
  publicCall<T>(path, { method: 'POST', body: JSON.stringify(body) })

/** Adresse jamais prouvée : le jeton à rendre avec le code que l'API vient d'envoyer (verifySignup). */
export const unverifiedToken = (e: unknown): string | null =>
  e instanceof ApiError && e.message === 'email_unverified' && typeof e.body.token === 'string' ? e.body.token : null

export const emailSignIn = (email: string, password: string) => open('/api/music/app/login', { email, password })

/** Compte créé, code envoyé par e-mail : le jeton à rendre avec le code (verifySignup). */
export const signUp = (name: string, email: string, password: string, elapsedMs: number) =>
  post<{ token: string }>('/api/music/app/signup', { name, email, password, website: '', elapsed_ms: elapsedMs })
    .then(r => r.token)

export const resendSignupCode = (email: string) =>
  post<{ token: string }>('/api/music/app/signup/resend', { email }).then(r => r.token)

export const verifySignup = (token: string, code: string) => open('/api/music/app/signup/verify', { token, code })

export const forgotPassword = (email: string) =>
  post<{ token: string }>('/api/music/app/password/forgot', { email }).then(r => r.token)

export const resetPassword = (token: string, code: string, newPassword: string) =>
  open('/api/music/app/password/reset', { token, code, new_password: newPassword })

let pending: ((result: User | SecondFactor | null) => void) | null = null

/** Ouvre l'écran e-mail et attend sa fin : le compte connecté, le second facteur à demander, ou null si fermé. */
export function askEmail(): Promise<User | SecondFactor | null> {
  pending?.(null)
  return new Promise(resolve => {
    pending = resolve
    router.push('/signin')
  })
}

export function finishEmail(result: User | SecondFactor | null): void {
  pending?.(result)
  pending = null
}
