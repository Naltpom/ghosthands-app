import { call } from '../lib/api'
import { localDay, type Practice } from './meter'

const APP = '/api/music/app'
const MIN_SECONDS = 5

export interface SongProgress { sheet_id: number; title: string; seconds: number; best_tempo: number; mastered: boolean }
export type Ring = 'amber' | 'sky' | 'violet' | 'rose' | 'mint'
export interface Moment { id: number; kind: 'milestone' | 'mastered' | 'freeze_used' | 'freeze_won'; points: number; n: number | null; title: string | null }
export interface Progress {
  streak: number; best_streak: number; streak_seconds: number; today_seconds: number; total_seconds: number
  week: { day: string; seconds: number }[]; history: { day: string; seconds: number }[]; history_full: boolean; mastered: number; songs: SongProgress[]
  points: number; freezes: number; max_freezes: number; frozen: string[]; moment: Moment | null
  ring: Ring | null; rings: Ring[]; all_rings: Ring[]; costs: { freeze: number; run: number; ring: number }
}

export const getProgress = () => call<Progress>(`${APP}/progress?day=${localDay()}`)
export const buyFreeze = () => call<{ points: number; freezes: number }>(`${APP}/rewards/freeze`, { method: 'POST' })
export const chooseRing = (ring: Ring | null) =>
  call<{ points: number; ring: Ring | null; rings: Ring[] }>(`${APP}/rewards/ring`, { method: 'PUT', body: JSON.stringify({ ring }) })
export const momentSeen = (id: number) => call<void>(`${APP}/rewards/moments/${id}/seen`, { method: 'POST' })

/** Une séance de moins de 5 s (morceau ouvert puis fermé) ne compte pas. */
export function sendPractice(p: Practice, sheetId?: number): Promise<void> {
  if (p.seconds < MIN_SECONDS) return Promise.resolve()
  return call<void>(`${APP}/practice`, { method: 'POST', body: JSON.stringify({
    day: localDay(), seconds: Math.min(3600, p.seconds), sheet_id: sheetId ?? null, tempo: Math.max(10, Math.min(190, p.tempo)),
    full_pass: p.fullPass,
  }) }).catch(() => {})
}
