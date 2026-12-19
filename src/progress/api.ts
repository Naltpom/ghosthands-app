import { call } from '../lib/api'
import { localDay, type Practice } from './meter'

const APP = '/api/music/app'
const MIN_SECONDS = 5

export interface SongProgress { sheet_id: number; title: string; seconds: number; best_tempo: number; mastered: boolean }
export interface Progress {
  streak: number; best_streak: number; streak_seconds: number; today_seconds: number; total_seconds: number
  week: { day: string; seconds: number }[]; mastered: number; songs: SongProgress[]
}

export const getProgress = () => call<Progress>(`${APP}/progress?day=${localDay()}`)

/** Une séance de moins de 5 s (morceau ouvert puis fermé) ne compte pas. */
export function sendPractice(p: Practice, sheetId?: number): void {
  if (p.seconds < MIN_SECONDS) return
  void call(`${APP}/practice`, { method: 'POST', body: JSON.stringify({
    day: localDay(), seconds: Math.min(3600, p.seconds), sheet_id: sheetId ?? null, tempo: Math.max(10, Math.min(190, p.tempo)),
    full_pass: p.fullPass,
  }) }).catch(() => {})
}
