import * as AppleAuthentication from 'expo-apple-authentication'
import * as Crypto from 'expo-crypto'
import { Platform } from 'react-native'
import { publicCall, saveSession, type User } from './api'
import { secondFactorOf, type SecondFactor } from './twofa'

export const appleAvailable = (): Promise<boolean> =>
  Platform.OS === 'ios' ? AppleAuthentication.isAvailableAsync() : Promise.resolve(false)

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}

export interface AppleProof { id_token: string; nonce: string; name?: string; authorization_code?: string }

/** Feuille Apple native. Apple reçoit l'empreinte SHA-256 du nonce, l'API le nonce brut. null : annulé. */
export async function appleProof(): Promise<AppleProof | null> {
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
  return { id_token: cred.identityToken, nonce, name, authorization_code: cred.authorizationCode ?? undefined }
}

/** Session de l'appareil ouverte par l'API avec le compte Apple. null : annulé ; sinon second facteur à demander
 * (secondFactorOf). */
export async function signInWithApple(): Promise<User | SecondFactor | null> {
  const proof = await appleProof()
  if (!proof) return null
  try {
    const out = await publicCall<{ refresh_token: string; access_token: string; expires_in: number; user: User }>(
      '/api/music/app/apple', { method: 'POST', body: JSON.stringify({ ...proof, platform: 'ios' }) })
    await saveSession(out.refresh_token, out.access_token, out.expires_in)
    return out.user
  } catch (e) {
    const next = secondFactorOf(e)
    if (next) return next
    throw e
  }
}
