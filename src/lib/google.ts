import Constants from 'expo-constants'
import { Platform } from 'react-native'
import { ApiError, publicCall, saveSession, type User } from './api'

const extra = (Constants.expoConfig?.extra || {}) as { googleWebClientId?: string }

/** Sur Android seulement : iOS n'a pas de client OAuth Google pour cette app, il garde Apple et la page web. */
export const googleAvailable = Platform.OS === 'android' && !!extra.googleWebClientId

/** Choix du compte Google du téléphone, puis session de l'appareil ouverte par l'API. Le jeton d'identité a pour
 * audience le Client ID web du site, déjà accepté par l'API. null : annulé ; 'two_factor' : compte à double
 * authentification, à connecter par la page web. */
export async function signInWithGoogle(): Promise<User | null | 'two_factor'> {
  const { GoogleSignin, isSuccessResponse } = await import('@react-native-google-signin/google-signin')
  GoogleSignin.configure({ webClientId: extra.googleWebClientId })
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
  const r = await GoogleSignin.signIn()
  if (!isSuccessResponse(r) || !r.data.idToken) return null
  // Le sélecteur de compte revient au prochain essai : la session Google n'est pas gardée dans l'app.
  GoogleSignin.signOut().catch(() => {})
  try {
    const out = await publicCall<{ refresh_token: string; access_token: string; expires_in: number; user: User }>(
      '/api/music/app/google', { method: 'POST', body: JSON.stringify({ credential: r.data.idToken, platform: 'android' }) })
    await saveSession(out.refresh_token, out.access_token, out.expires_in)
    return out.user
  } catch (e) {
    if (e instanceof ApiError && e.status === 403 && e.message === 'two_factor_required') return 'two_factor'
    throw e
  }
}
