import { router, useRootNavigationState } from 'expo-router'
import { useEffect, useRef } from 'react'
import { useSession } from '../lib/session'
import { loadPrefs } from '../lib/usePrefs'
import { markOnboarding, myProfile } from '../social/api'
import type { Profile } from '../social/types'
import { nextStep, ONBOARDING_VERSION } from './version'

/** Après le pseudo (ou d'emblée sans compte) : accueil guidé si sa version n'a pas été vue. `replace` quand on sort
 * de l'écran du pseudo, pour ne pas y revenir. */
export async function continueOnboarding(profile: Profile | null, signedIn: boolean, replace = false): Promise<void> {
  const step = nextStep((await loadPrefs()).onboardingVersion, profile, signedIn)
  if (step === 'handle') router.push('/handle')
  else if (step === 'onboarding') {
    if (replace) router.replace('/onboarding')
    else router.push('/onboarding')
  }
  else {
    if (replace) router.back()
    if (step === 'sync') void markOnboarding(ONBOARDING_VERSION).catch(() => {})
  }
}

/** Pseudo obligatoire d'abord pour un compte qui n'en a pas, puis accueil guidé versionné par compte (et par
 * téléphone sans compte). Vérifié une fois par ouverture de l'app et par compte. */
export function Gates() {
  const { user, ready } = useSession()
  const mounted = !!useRootNavigationState()?.key
  const asked = useRef<number | 'guest' | null>(null)

  useEffect(() => {
    if (!mounted || !ready) return
    const who = user ? user.id : 'guest'
    if (asked.current === who) return
    asked.current = who
    if (!user) void continueOnboarding(null, false)
    else myProfile().then(p => continueOnboarding(p, true), () => {})
  }, [mounted, ready, user])

  return null
}
