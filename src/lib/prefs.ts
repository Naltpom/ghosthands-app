import type { LangPref } from './i18n.ts'

export interface Prefs { metronome: boolean; tempo: number; lang: LangPref }

export const TEMPOS = [50, 75, 100] as const
export const LANG_PREFS: LangPref[] = ['system', 'en', 'fr']
export const DEFAULT_PREFS: Prefs = { metronome: true, tempo: 100, lang: 'system' }

export function parsePrefs(raw: string | null): Prefs {
  try {
    const v = JSON.parse(raw ?? '{}') as Partial<Prefs>
    return {
      metronome: typeof v.metronome === 'boolean' ? v.metronome : DEFAULT_PREFS.metronome,
      tempo: (TEMPOS as readonly number[]).includes(v.tempo as number) ? (v.tempo as number) : DEFAULT_PREFS.tempo,
      lang: LANG_PREFS.includes(v.lang as LangPref) ? (v.lang as LangPref) : DEFAULT_PREFS.lang,
    }
  } catch {
    return DEFAULT_PREFS
  }
}
