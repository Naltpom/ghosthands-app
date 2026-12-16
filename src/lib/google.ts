import Constants from 'expo-constants'
import { Platform } from 'react-native'
import { publicCall, saveSession, type User } from './api'
import { secondFactorOf, type SecondFactor } from './twofa'

const extra = (Constants.expoConfig?.extra || {}) as { googleWebClientId?: string; googleIosClientId?: string }

export const googleAvailable = !!extra.googleWebClientId

/** Choix du compte Google du téléphone, puis session de l'appareil ouverte par l'API. Le jeton d'identité a pour
 * audience le Client ID web du site, déjà accepté par l'API. null : annulé ; sinon second facteur à
 * demander (secondFactorOf). */
export async function signInWithGoogle(): Promise<User | SecondFactor | null> {
  const { GoogleSignin, isSuccessResponse } = await import('@react-native-google-signin/google-signin')
  GoogleSignin.configure({ webClientId: extra.googleWebClientId, iosClientId: extra.googleIosClientId })
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
  const r = await GoogleSignin.signIn()
  if (!isSuccessResponse(r) || !r.data.idToken) return null
  // Le sélecteur de compte revient au prochain essai : la session Google n'est pas gardée dans l'app.
  GoogleSignin.signOut().catch(() => {})
  try {
    const out = await publicCall<{ refresh_token: string; access_token: string; expires_in: number; user: User }>(
      '/api/music/app/google', { method: 'POST', body: JSON.stringify({ credential: r.data.idToken, platform: Platform.OS }) })
    await saveSession(out.refresh_token, out.access_token, out.expires_in)
    return out.user
  } catch (e) {
    const next = secondFactorOf(e)
    if (next) return next
    throw e
  }
}
