/** À monter quand l'accueil guidé change assez pour être remontré à tous. */
export const ONBOARDING_VERSION = 1

export type NextStep = 'handle' | 'onboarding' | null

/** Étape suivante : un compte sans pseudo le choisit d'abord, puis voit l'accueil tant qu'il n'a pas vu la version
 * en cours ; ce que le téléphone a vu ne compte que sans compte. */
export function nextStep(local: number, account: { onboarding_version?: number } | null | undefined, signedIn: boolean): NextStep {
  if (!signedIn) return local < ONBOARDING_VERSION ? 'onboarding' : null
  if (!account) return 'handle'
  return (account.onboarding_version ?? 0) < ONBOARDING_VERSION ? 'onboarding' : null
}
