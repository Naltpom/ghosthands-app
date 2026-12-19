import { call } from '../lib/api'
import type { Board } from './board'
import type { Level } from './model'

const path = (id: number) => `/api/music/app/sheets/${id}/game`

export const getBoard = (id: number, level: Level) => call<Board>(`${path(id)}?level=${level}`)

/** Partie ouverte par l'API : elle compte l'essai Difficile gratuit et date le départ ; le jeton accompagne le score. */
export const startRun = (id: number, level: Level) =>
  call<{ run: string }>(`${path(id)}/runs`, { method: 'POST', body: JSON.stringify({ level }) }).then(r => r.run)

export const submitScore = (id: number, level: Level, score: number, stars: number, run: string) =>
  call<Board>(path(id), { method: 'PUT', body: JSON.stringify({ level, score, stars, run }) })
