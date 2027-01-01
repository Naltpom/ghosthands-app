import { LOCALES, type Lang } from '../lib/i18n'

/** Place du compte parmi les inscrits de l'app ; `seen` : l'annonce a déjà été montrée, sur ce téléphone ou un autre. */
export interface Member { number: number; total: number; seen: boolean }

export const memberVars = (m: Member, lang: Lang) =>
  ({ n: m.number.toLocaleString(LOCALES[lang]), total: m.total.toLocaleString(LOCALES[lang]) })
