export const PASSWORD_MIN = 8

/** Adresse plausible : l'API vérifie le reste. */
export const emailOk = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())

export type EmailError = 'wrongCredentials' | 'wrongCode' | 'expired' | 'tooMany' | 'taken' | 'short' | 'rejected' | 'blocked' | 'error'

/** Clé du message (`email.<clé>`) d'un refus de l'API, d'après son statut et son `detail`. */
export function emailError(status: number, detail: string): EmailError {
  if (status === 429) return 'tooMany'
  if (status === 409) return 'taken'
  if (status === 422) return 'short'
  const known: Record<string, EmailError> = {
    wrong_credentials: 'wrongCredentials', wrong_code: 'wrongCode', code_expired: 'expired', signup_rejected: 'rejected',
    account_blocked: 'blocked',
  }
  return known[detail] ?? 'error'
}
