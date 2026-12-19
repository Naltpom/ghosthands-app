/** À monter quand l'accueil guidé change assez pour être remontré à tous. */
export const ONBOARDING_VERSION = 1

export type NextStep = 'handle' | 'onboarding' | 'sync' | null

/** Étape suivante : un compte sans pseudo le choisit d'abord ; l'accueil se montre si ni le compte ni le téléphone
 * n'ont vu la version en cours (vu sur le téléphone avant la connexion : on le note seulement sur le compte). */
export function nextStep(local: number, account: { onboarding_version?: number } | null | undefined, signedIn: boolean): NextStep {
  if (!signedIn) return local < ONBOARDING_VERSION ? 'onboarding' : null
  if (!account) return 'handle'
  if ((account.onboarding_version ?? 0) >= ONBOARDING_VERSION) return null
  return local >= ONBOARDING_VERSION ? 'sync' : 'onboarding'
}
