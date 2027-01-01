import { DEFAULT_BACKING, readMix, type Mix } from '../backing/model.ts'
import type { LangPref } from './i18n.ts'

/** Vue d'un instrument : 1 (par défaut, rendu 3D), 2 (épuré) ou 3 (parcours dans un décor, `src/ride/`). */
export type VisualStyle = 1 | 2 | 3
export const RIDE = 3
/** Vues dessinées par l'instrument lui-même. */
export type PanelStyle = Exclude<VisualStyle, typeof RIDE>

/** Fond du morceau à l'écran de jeu : derrière la page, aussi derrière les notes, ou aucun. */
export type BackdropPref = 'page' | 'notes' | 'off'

/** Sens de l'écran pendant une partie. */
export type GameScreen = 'portrait' | 'landscape'

/** Écrit sur les notes de violon : numéro du doigt (0 à vide) ou nom de la note. */
export type ViolinLabels = 'fingers' | 'notes'

/** `styles` : par clé d'instrument de l'API ('batterie', 'piano'…) ; `instrument` : dernier onglet du catalogue ;
 * `instruments` : instruments cochés à l'accueil guidé (vide : jamais choisis), goûts de départ du fil ;
 * `latencyMs` : retard entre le son joué et le toucher de l'élève, mesuré par le réglage du jeu (null = jamais mesuré) ;
 * `level` : niveau choisi au premier lancement (1 à 5) ; `onboardingVersion` : dernière version de l'accueil guidé vue sur ce téléphone
 * (0 : jamais) ; `backing` et `mix` : volumes de l'accompagnement (`src/backing/`). */
export interface Prefs extends Mix {
  metronome: boolean; tempo: number; lang: LangPref; styles: Record<string, VisualStyle>; instrument: string
  instruments: string[]
  latencyMs: number | null; level: number | null; onboardingVersion: number; countIn: boolean; colorBlind: boolean; backdrop: BackdropPref
  violinLabels: ViolinLabels; gameScreen: GameScreen
}

export const TEMPOS = [50, 75, 100] as const
export const LANG_PREFS: LangPref[] = ['system', 'en', 'fr']
export const VISUAL_STYLES: VisualStyle[] = [1, 2, RIDE]
export const BACKDROPS: BackdropPref[] = ['page', 'notes', 'off']
export const VIOLIN_LABELS: ViolinLabels[] = ['fingers', 'notes']
export const GAME_SCREENS: GameScreen[] = ['portrait', 'landscape']
export const MAX_LATENCY_MS = 400
export const MAX_INSTRUMENTS = 8
export const DEFAULT_PREFS: Prefs = { metronome: true, tempo: 100, lang: 'system', styles: {}, instrument: 'batterie', instruments: [], latencyMs: null, level: null, onboardingVersion: 0, countIn: true, colorBlind: false, backdrop: 'notes', violinLabels: 'fingers', gameScreen: 'portrait', backing: DEFAULT_BACKING, mix: {} }

const isKey = (v: unknown): v is string => typeof v === 'string' && /^[a-z]{2,40}$/.test(v)

export function parsePrefs(raw: string | null): Prefs {
  try {
    const v = JSON.parse(raw ?? '{}') as Partial<Prefs>
    return {
      metronome: typeof v.metronome === 'boolean' ? v.metronome : DEFAULT_PREFS.metronome,
      tempo: (TEMPOS as readonly number[]).includes(v.tempo as number) ? (v.tempo as number) : DEFAULT_PREFS.tempo,
      lang: LANG_PREFS.includes(v.lang as LangPref) ? (v.lang as LangPref) : DEFAULT_PREFS.lang,
      styles: Object.fromEntries(Object.entries(typeof v.styles === 'object' && v.styles ? v.styles : {})
        .filter(([, x]) => VISUAL_STYLES.includes(x as VisualStyle))) as Record<string, VisualStyle>,
      instrument: isKey(v.instrument) ? v.instrument : DEFAULT_PREFS.instrument,
      instruments: Array.isArray(v.instruments) ? [...new Set(v.instruments.filter(isKey))].slice(0, MAX_INSTRUMENTS) : [],
      latencyMs: typeof v.latencyMs === 'number' && Math.abs(v.latencyMs) <= MAX_LATENCY_MS ? Math.round(v.latencyMs) : null,
      level: Number.isInteger(v.level) && (v.level as number) >= 1 && (v.level as number) <= 5 ? v.level as number : null,
      // Des préférences déjà enregistrées sans ce champ : l'app était installée avant l'accueil guidé.
      onboardingVersion: Number.isInteger(v.onboardingVersion) && (v.onboardingVersion as number) > 0 ? v.onboardingVersion as number : 0,
      countIn: typeof v.countIn === 'boolean' ? v.countIn : DEFAULT_PREFS.countIn,
      colorBlind: v.colorBlind === true,
      backdrop: BACKDROPS.includes(v.backdrop as BackdropPref) ? (v.backdrop as BackdropPref) : DEFAULT_PREFS.backdrop,
      violinLabels: v.violinLabels === 'notes' ? 'notes' : DEFAULT_PREFS.violinLabels,
      gameScreen: v.gameScreen === 'landscape' ? 'landscape' : DEFAULT_PREFS.gameScreen,
      ...readMix(v.backing, v.mix),
    }
  } catch {
    return DEFAULT_PREFS
  }
}

/** Instruments de l'utilisateur : ceux de l'accueil guidé, sinon l'onglet ouvert du catalogue. */
export function chosenInstruments(prefs: Pick<Prefs, 'instrument' | 'instruments'>): string[] {
  return prefs.instruments.length ? prefs.instruments : [prefs.instrument]
}

export function styleOf(prefs: Pick<Prefs, 'styles'>, instrument: string): VisualStyle {
  return prefs.styles[instrument] ?? 1
}

/** Vue d'un aperçu (fil) : le parcours, trop lourd à charger à chaque carte, y laisse la place à la 3D. */
export function panelStyleOf(prefs: Pick<Prefs, 'styles'>, instrument: string): PanelStyle {
  const style = styleOf(prefs, instrument)
  return style === RIDE ? 1 : style
}
