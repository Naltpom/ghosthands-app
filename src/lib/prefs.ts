export interface Prefs { metronome: boolean; tempo: number }

export const TEMPOS = [50, 75, 100] as const
export const DEFAULT_PREFS: Prefs = { metronome: true, tempo: 100 }

export function parsePrefs(raw: string | null): Prefs {
  try {
    const v = JSON.parse(raw ?? '{}') as Partial<Prefs>
    return {
      metronome: typeof v.metronome === 'boolean' ? v.metronome : DEFAULT_PREFS.metronome,
      tempo: (TEMPOS as readonly number[]).includes(v.tempo as number) ? (v.tempo as number) : DEFAULT_PREFS.tempo,
    }
  } catch {
    return DEFAULT_PREFS
  }
}
