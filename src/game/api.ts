import { call } from '../lib/api'
import type { Board, BoardEntry } from './board'
import type { Level } from './model'
import { MAX_TRACKS } from '../orchestra/tracks'

/**
 * Morceau du jeu : une partition du catalogue ou une publication de la communauté ; une publication à plusieurs
 * instruments a un classement par piste (`track`, 0 = la principale).
 */
export interface GameSong { kind: 'sheet' | 'post'; id: number; track?: number }

export const gameSong = (id: string | number, source?: string, track?: string | number): GameSong => {
  const t = source === 'community' ? Math.max(0, Math.min(MAX_TRACKS - 1, Number(track) || 0)) : 0
  return { kind: source === 'community' ? 'post' : 'sheet', id: Number(id), ...(t ? { track: t } : {}) }
}

/** Paramètres de route qui rouvrent ce morceau dans le jeu, son classement ou un défi. */
export const songParams = (song: GameSong) =>
  (song.kind === 'post' ? { id: String(song.id), source: 'community', ...(song.track ? { track: String(song.track) } : {}) } : { id: String(song.id) })

const path = (song: GameSong) => `/api/music/app/${song.kind === 'post' ? 'community' : 'sheets'}/${song.id}/game`
const trackQuery = (song: GameSong, sep: '?' | '&') => (song.track ? `${sep}track=${song.track}` : '')

export const getBoard = (song: GameSong, level: Level) => call<Board>(`${path(song)}?level=${level}${trackQuery(song, '&')}`)

export type Pay = 'points' | 'ad'

/** Partie ouverte par l'API : elle compte l'essai Difficile gratuit (ou débite des points, ou prend une partie offerte
 * par une pub) et date le départ ; le jeton accompagne le score. */
export const startRun = (song: GameSong, level: Level, pay?: Pay) =>
  call<{ run: string }>(`${path(song)}/runs${trackQuery(song, '?')}`, {
    method: 'POST', body: JSON.stringify({ level, points: pay === 'points', ad: pay === 'ad' }),
  }).then(r => r.run)

export const submitScore = (song: GameSong, level: Level, score: number, stars: number, run: string) =>
  call<Board>(`${path(song)}${trackQuery(song, '?')}`, { method: 'PUT', body: JSON.stringify({ level, score, stars, run }) })

export interface Challenge {
  id: number; from: string; sheet_id: number | null; post_id: number | null; title: string; level: Level; score: number
  beaten: boolean; created_at: string
}

export const challengeSong = (c: Challenge): GameSong =>
  (c.post_id !== null ? { kind: 'post', id: c.post_id } : { kind: 'sheet', id: c.sheet_id ?? 0 })

export const sendChallenge = (handle: string, song: GameSong, level: Level) =>
  call<{ id: number; score: number }>('/api/music/app/challenges', {
    method: 'POST', body: JSON.stringify({ handle, [song.kind === 'post' ? 'post_id' : 'sheet_id']: song.id, level }),
  })
export const listChallenges = () => call<{ items: Challenge[] }>('/api/music/app/challenges').then(d => d.items)

interface SeasonEntry { rank: number; handle: string; stars: number; mine: boolean }
const asEntry = (e: SeasonEntry): BoardEntry => ({ ...e, score: e.stars })

/** Saison du mois d'un mode, rendue comme un classement : le score y est le total d'étoiles. */
export const getSeason = (level: Level) =>
  call<{ month: string; level: Level; total: number; top: SeasonEntry[]; me: SeasonEntry | null }>(`/api/music/app/season?level=${level}`)
    .then(s => ({ month: s.month, board: { level, total: s.total, top: s.top.map(asEntry), around: [], me: s.me && asEntry(s.me) } as Board }))
