import { router, useRootNavigationState, useSegments } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { hasSession } from '../lib/api'
import { launchChecked, storeDone } from '../lib/launch'
import { useSession } from '../lib/session'
import { loadPrefs } from '../lib/usePrefs'
import { toAnnounce } from '../members/model'
import { useMemberWelcome } from '../members/useMemberWelcome'
import { myProfile } from '../social/api'
import type { Profile } from '../social/types'
import { screenName } from '../telemetry/queue'
import { canInterrupt } from '../updates/interrupt'
import { nextStep } from './version'

/** Après le pseudo (ou d'emblée sans compte) : accueil guidé si sa version n'a pas été vue. `replace` quand on sort
 * de l'écran du pseudo, pour ne pas y revenir. Rend vrai si une étape s'ouvre. */
export async function continueOnboarding(profile: Profile | null, signedIn: boolean, replace = false): Promise<boolean> {
  const step = nextStep((await loadPrefs()).onboardingVersion, profile, signedIn)
  if (step === 'handle') router.push('/handle')
  else if (step === 'onboarding') {
    if (replace) router.replace('/onboarding')
    else router.push('/onboarding')
  }
  else if (replace) router.back()
  return step !== null
}

/** Lancement sans compte : la connexion est proposée avant l'accueil guidé, que sa fermeture enchaîne
 * (`app/welcome.tsx`). Une session gardée que le réseau n'a pas pu vérifier n'est pas une absence de compte.
 * `calm` : l'écran ouvert au bout de l'attente n'est ni une partie ni une saisie. */
async function openAsGuest(calm: () => boolean): Promise<boolean> {
  await storeDone
  if ((await hasSession()) || !calm()) return false
  router.navigate('/welcome?launch=1')
  return true
}

/** Pseudo obligatoire d'abord pour un compte qui n'en a pas, puis accueil guidé versionné par compte (et par
 * téléphone sans compte) ; sans compte au lancement, la connexion passe devant. Vérifié une
 * fois par ouverture de l'app et par compte. L'annonce du numéro d'inscrit passe en dernier. */
export function Gates() {
  const { user, member, admin, ready } = useSession()
  const mounted = !!useRootNavigationState()?.key
  const screen = useRef<string | null>(null)
  screen.current = screenName(useSegments())
  const asked = useRef<number | 'guest' | null>(null)
  const [passed, setPassed] = useState<number | 'guest' | null>(null)
  useMemberWelcome(!!user && passed === user.id, screen.current)

  useEffect(() => {
    if (!mounted || !ready) return
    const who = user ? user.id : 'guest'
    if (asked.current === who) return
    const launching = asked.current === null
    asked.current = who
    const opened = user ? myProfile().then(p => continueOnboarding(p, true))
      : launching ? openAsGuest(() => canInterrupt(screen.current)) : continueOnboarding(null, false)
    const announcing = toAnnounce(member, admin)
    opened.then(shown => launchChecked('gates', shown || announcing), () => launchChecked('gates', true))
    Promise.all([opened, storeDone]).then(() => setPassed(who), () => {})
  }, [mounted, ready, user])

  return null
}
