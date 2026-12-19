import type { LangPref } from './i18n.ts'

/** Style visuel d'un instrument : 1 (par défaut, rendu 3D) ou 2 (épuré). */
export type VisualStyle = 1 | 2

/** `styles` : par clé d'instrument de l'API ('batterie', 'piano'…) ; `instrument` : dernier onglet du catalogue ;
 * `latencyMs` : retard entre le son joué et le toucher de l'élève, mesuré par le réglage du jeu (null = jamais mesuré) ;
 * `level` : niveau choisi au premier lancement (1 à 5) ; `onboardingVersion` : dernière version de l'accueil guidé vue sur ce téléphone
 * (0 : jamais). */
export interface Prefs {
  metronome: boolean; tempo: number; lang: LangPref; styles: Record<string, VisualStyle>; instrument: string
  latencyMs: number | null; level: number | null; onboardingVersion: number; countIn: boolean; colorBlind: boolean
}

export const TEMPOS = [50, 75, 100] as const
export const LANG_PREFS: LangPref[] = ['system', 'en', 'fr']
export const VISUAL_STYLES: VisualStyle[] = [1, 2]
export const MAX_LATENCY_MS = 400
export const DEFAULT_PREFS: Prefs = { metronome: true, tempo: 100, lang: 'system', styles: {}, instrument: 'batterie', latencyMs: null, level: null, onboardingVersion: 0, countIn: true, colorBlind: false }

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
      latencyMs: typeof v.latencyMs === 'number' && Math.abs(v.latencyMs) <= MAX_LATENCY_MS ? Math.round(v.latencyMs) : null,
      level: Number.isInteger(v.level) && (v.level as number) >= 1 && (v.level as number) <= 5 ? v.level as number : null,
      // Des préférences déjà enregistrées sans ce champ : l'app était installée avant l'accueil guidé.
      onboardingVersion: Number.isInteger(v.onboardingVersion) && (v.onboardingVersion as number) > 0 ? v.onboardingVersion as number : 0,
      countIn: typeof v.countIn === 'boolean' ? v.countIn : DEFAULT_PREFS.countIn,
      colorBlind: v.colorBlind === true,
    }
  } catch {
    return DEFAULT_PREFS
  }
}

export function styleOf(prefs: Pick<Prefs, 'styles'>, instrument: string): VisualStyle {
  return prefs.styles[instrument] ?? 1
}
