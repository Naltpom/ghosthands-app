export type CodeKind = 'totp' | 'recovery'

/** Code de l'app d'authentification : les 6 chiffres, espaces et tirets de la saisie retirés ; null s'il en manque. */
export function totpCode(input: string): string | null {
  const digits = input.replace(/[\s-]/g, '')
  return /^\d{6}$/.test(digits) ? digits : null
}

/** Code de secours au format de l'API (« abcde-fghij ») : casse, espaces et tiret de la saisie libres. */
export function recoveryCode(input: string): string | null {
  const raw = input.toLowerCase().replace(/[\s-]/g, '')
  return /^[0-9a-f]{10}$/.test(raw) ? `${raw.slice(0, 5)}-${raw.slice(5)}` : null
}

export const codeFor = (kind: CodeKind, input: string) => (kind === 'totp' ? totpCode(input) : recoveryCode(input))

/** Clé TOTP lisible à recopier : groupes de 4 caractères. */
export const groupedSecret = (secret: string) => secret.replace(/(.{4})(?=.)/g, '$1 ')
