import { call } from '../lib/api'
import type { Level } from './model'

export interface BoardEntry { rank: number | null; handle: string | null; score: number; stars: number | null; mine: boolean }
export interface Board { level: Level; top: BoardEntry[]; me: BoardEntry | null }

const path = (id: number) => `/api/music/app/sheets/${id}/game`

export const getBoard = (id: number, level: Level) => call<Board>(`${path(id)}?level=${level}`)

export const submitScore = (id: number, level: Level, score: number, stars: number) =>
  call<Board>(path(id), { method: 'PUT', body: JSON.stringify({ level, score, stars }) })
