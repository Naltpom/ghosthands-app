import { router } from 'expo-router'
import { ApiError } from '../lib/api'

/** Envoie vers l'écran qui débloque une action sociale refusée ; vrai si l'erreur est ainsi traitée. */
export function handleSocialError(e: unknown): boolean {
  if (!(e instanceof ApiError)) return false
  if (e.status === 409 && e.message === 'profile_required') { router.push('/profile'); return true }
  return false
}
