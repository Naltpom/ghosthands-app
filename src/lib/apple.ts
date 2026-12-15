import * as AppleAuthentication from 'expo-apple-authentication'
import * as Crypto from 'expo-crypto'
import { Platform } from 'react-native'
import { ApiError, publicCall, saveSession, type User } from './api'

export const appleAvailable = (): Promise<boolean> =>
  Platform.OS === 'ios' ? AppleAuthentication.isAvailableAsync() : Promise.resolve(false)

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}

/** Feuille Apple native, puis session de l'appareil ouverte par l'API. Apple reçoit l'empreinte SHA-256 du nonce,
 * l'API le nonce brut. null : annulé ; 'two_factor' : compte à double authentification, à connecter par la page web. */
export async function signInWithApple(): Promise<User | null | 'two_factor'> {
  const nonce = hex(Crypto.getRandomBytes(32))
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce)
  let cred: AppleAuthentication.AppleAuthenticationCredential
  try {
    cred = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: hashed,
    })
  } catch (e) {
    if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null
    throw e
  }
  if (!cred.identityToken) return null
  const name = [cred.fullName?.givenName, cred.fullName?.familyName].filter(Boolean).join(' ') || undefined
  try {
    const out = await publicCall<{ refresh_token: string; access_token: string; expires_in: number; user: User }>(
      '/api/music/app/apple', { method: 'POST', body: JSON.stringify({
        id_token: cred.identityToken, nonce, name, authorization_code: cred.authorizationCode ?? undefined, platform: 'ios',
      }) })
    await saveSession(out.refresh_token, out.access_token, out.expires_in)
    return out.user
  } catch (e) {
    if (e instanceof ApiError && e.status === 403 && e.message === 'two_factor_required') return 'two_factor'
    throw e
  }
}
