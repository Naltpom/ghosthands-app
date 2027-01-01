import { LOCALES, type Lang } from '../lib/i18n'

/** Place du compte parmi les inscrits de l'app et parmi ceux de la plateforme de ce téléphone ; `seen` : l'annonce a
 * déjà été montrée, sur ce téléphone ou un autre. */
export interface Member {
  number: number
  total: number
  seen: boolean
  platform: { name: 'android' | 'ios'; number: number; total: number } | null
}

export const memberVars = (m: { number: number; total: number }, lang: Lang) =>
  ({ n: m.number.toLocaleString(LOCALES[lang]), total: m.total.toLocaleString(LOCALES[lang]) })

export const platformVars = (p: NonNullable<Member['platform']>, lang: Lang) =>
  ({ ...memberVars(p, lang), platform: p.name === 'ios' ? 'iPhone' : 'Android' })

/** Numéro encore à annoncer ; aux admins seulement tant que le film n'est pas validé sur téléphone. */
export const toAnnounce = (member: Member | null, admin: boolean) => admin && !!member && !member.seen
