import en from 'i18n-iso-countries/langs/en.json'
import fr from 'i18n-iso-countries/langs/fr.json'
import type { Lang } from '../../lib/i18n'

const NAMES: Record<Lang, Record<string, string | string[]>> = { en: en.countries, fr: fr.countries }

/** Table embarquée : Hermes n'a pas Intl.DisplayNames partout. */
export function countryName(code: string, lang: Lang): string {
  const name = NAMES[lang][code] ?? code
  return typeof name === 'string' ? name : name[0]
}
