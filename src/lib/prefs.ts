import type { LangPref } from './i18n.ts'

/** Style visuel d'un instrument : 1 (par défaut, rendu 3D) ou 2 (épuré). */
export type VisualStyle = 1 | 2

/** `styles` : par clé d'instrument de l'API ('batterie', 'piano'…) ; `instrument` : dernier onglet du catalogue. */
export interface Prefs { metronome: boolean; tempo: number; lang: LangPref; styles: Record<string, VisualStyle>; instrument: string }

export const TEMPOS = [50, 75, 100] as const
export const LANG_PREFS: LangPref[] = ['system', 'en', 'fr']
export const VISUAL_STYLES: VisualStyle[] = [1, 2]
export const DEFAULT_PREFS: Prefs = { metronome: true, tempo: 100, lang: 'system', styles: {}, instrument: 'batterie' }

export function parsePrefs(raw: string | null): Prefs {
  try {
    const v = JSON.parse(raw ?? '{}') as Partial<Prefs>
    return {
      metronome: typeof v.metronome === 'boolean' ? v.metronome : DEFAULT_PREFS.metronome,
      tempo: (TEMPOS as readonly number[]).includes(v.tempo as number) ? (v.tempo as number) : DEFAULT_PREFS.tempo,
      lang: LANG_PREFS.includes(v.lang as LangPref) ? (v.lang as LangPref) : DEFAULT_PREFS.lang,
      styles: Object.fromEntries(Object.entries(typeof v.styles === 'object' && v.styles ? v.styles : {})
        .filter(([, x]) => VISUAL_STYLES.includes(x as VisualStyle))) as Record<string, VisualStyle>,
      instrument: typeof v.instrument === 'string' && /^[a-z]{2,40}$/.test(v.instrument) ? v.instrument : DEFAULT_PREFS.instrument,
    }
  } catch {
    return DEFAULT_PREFS
  }
}

export function styleOf(prefs: Pick<Prefs, 'styles'>, instrument: string): VisualStyle {
  return prefs.styles[instrument] ?? 1
}
