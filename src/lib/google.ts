import Constants from 'expo-constants'
import { Platform } from 'react-native'
import { publicCall, saveSession, type User } from './api'
import { secondFactorOf, type SecondFactor } from './twofa'

const extra = (Constants.expoConfig?.extra || {}) as { googleWebClientId?: string; googleIosClientId?: string }

export const googleAvailable = !!extra.googleWebClientId

/** Jeton d'identité du compte Google choisi sur le téléphone, d'audience le Client ID web du site, déjà accepté par
 * l'API ; null : annulé. */
export async function googleIdToken(): Promise<string | null> {
  const { GoogleSignin, isSuccessResponse } = await import('@react-native-google-signin/google-signin')
  GoogleSignin.configure({ webClientId: extra.googleWebClientId, iosClientId: extra.googleIosClientId })
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
  const r = await GoogleSignin.signIn()
  if (!isSuccessResponse(r) || !r.data.idToken) return null
  // Le sélecteur de compte revient au prochain essai : la session Google n'est pas gardée dans l'app.
  GoogleSignin.signOut().catch(() => {})
  return r.data.idToken
}

/** Session de l'appareil ouverte par l'API avec le compte Google choisi. null : annulé ; sinon second facteur à
 * demander (secondFactorOf). */
export async function signInWithGoogle(): Promise<User | SecondFactor | null> {
  const credential = await googleIdToken()
  if (!credential) return null
  try {
    const out = await publicCall<{ refresh_token: string; access_token: string; expires_in: number; user: User }>(
      '/api/music/app/google', { method: 'POST', body: JSON.stringify({ credential, platform: Platform.OS }) })
    await saveSession(out.refresh_token, out.access_token, out.expires_in)
    return out.user
  } catch (e) {
    const next = secondFactorOf(e)
    if (next) return next
    throw e
  }
}
