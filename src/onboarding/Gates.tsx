import { router, useRootNavigationState } from 'expo-router'
import { useEffect, useRef } from 'react'
import { useSession } from '../lib/session'
import { loadPrefs } from '../lib/usePrefs'
import { myProfile } from '../social/api'

/** Accueil guidé au premier lancement, puis choix du pseudo pour un compte connecté qui n'en a pas (une fois par
 * ouverture de l'app et par compte). */
export function Gates() {
  const { user, ready } = useSession()
  const mounted = !!useRootNavigationState()?.key
  const asked = useRef<number | null>(null)

  useEffect(() => {
    if (mounted) void loadPrefs().then(p => { if (!p.onboarded) router.push('/onboarding') })
  }, [mounted])

  useEffect(() => {
    if (!mounted || !ready || !user || asked.current === user.id) return
    asked.current = user.id
    myProfile().then(p => { if (!p) router.push('/handle') }, () => {})
  }, [mounted, ready, user])

  return null
}
