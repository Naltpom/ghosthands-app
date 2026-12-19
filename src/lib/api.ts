import * as SecureStore from 'expo-secure-store'
import { API_URL } from './config'

const REFRESH_KEY = 'gh.refresh'

export interface User { id: number; email: string | null; name: string | null; password_login?: boolean }
/** `pro` = créateur ; `plan` vaut `player` pour l'abonnement joueur (tout jouer, sans les outils). */
export interface Entitlement { pro: boolean; plan?: 'player' | 'creator' | null; source: 'google' | 'apple' | 'web' | 'gift' | null; expires_at: string | null; product_id?: string; renewing?: boolean }

export class ApiError extends Error {
  constructor(readonly status: number, message: string, readonly body: Record<string, unknown> = {}) { super(message) }
}

let access: { token: string; until: number } | null = null
let refreshing: Promise<string | null> | null = null

/** Refus faute d'abonnement : l'abonnement a changé depuis la dernière lecture, la session le relit. */
const PLAN_REFUSALS = new Set(['pro_required', 'plan_required', 'subscription_required', 'full_song_required'])
const planListeners = new Set<() => void>()

export function onPlanRefused(listener: () => void): () => void {
  planListeners.add(listener)
  return () => { planListeners.delete(listener) }
}

async function raw<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', ...(init.headers as Record<string, string>) }
  if (typeof init.body === 'string') headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${API_URL}${path}`, { ...init, headers, credentials: 'omit' })
  if (res.status === 204) return undefined as T
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const detail = (body as { detail?: unknown }).detail
    if (res.status === 403 && typeof detail === 'string' && PLAN_REFUSALS.has(detail)) planListeners.forEach(l => l())
    throw new ApiError(res.status, typeof detail === 'string' ? detail : `HTTP ${res.status}`, body as Record<string, unknown>)
  }
  return body as T
}

export async function saveSession(refreshToken: string, accessToken: string, expiresIn: number): Promise<void> {
  await SecureStore.setItemAsync(REFRESH_KEY, refreshToken)
  access = { token: accessToken, until: Date.now() + (expiresIn - 60) * 1000 }
}

export async function hasSession(): Promise<boolean> {
  return !!(await SecureStore.getItemAsync(REFRESH_KEY).catch(() => null))
}

async function accessToken(force = false): Promise<string | null> {
  if (!force && access && access.until > Date.now()) return access.token
  refreshing ??= (async () => {
    const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY).catch(() => null)
    if (!refreshToken) return null
    try {
      const out = await raw<{ access_token: string; expires_in: number; refresh_token?: string }>('/api/music/app/refresh', {
        method: 'POST', body: JSON.stringify({ refresh_token: refreshToken, rotate: true }),
      })
      if (out.refresh_token) await SecureStore.setItemAsync(REFRESH_KEY, out.refresh_token)
      access = { token: out.access_token, until: Date.now() + (out.expires_in - 60) * 1000 }
      return out.access_token
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) await clearSession()
      return null
    }
  })().finally(() => { refreshing = null })
  return refreshing
}

export async function clearSession(): Promise<void> {
  access = null
  await SecureStore.deleteItemAsync(REFRESH_KEY).catch(() => {})
}

export async function signOut(): Promise<void> {
  const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY).catch(() => null)
  if (refreshToken) await raw('/api/music/app/logout', { method: 'POST', body: JSON.stringify({ refresh_token: refreshToken }) }).catch(() => {})
  await clearSession()
}

/** Appel de l'API avec le compte s'il y en a un ; jeton refusé : un seul renouvellement puis nouvel essai. */
export async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await accessToken()
  try {
    return await raw<T>(path, init, token)
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401 || !token) throw e
    return raw<T>(path, init, await accessToken(true))
  }
}

export const publicCall = raw

/** En-tête du compte pour un fichier lu hors de `call` (son complet d'un morceau). */
export async function authHeaders(): Promise<Record<string, string>> {
  const token = await accessToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}
