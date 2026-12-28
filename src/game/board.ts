import { isSpeedrun, type Level } from './model.ts'

export interface BoardEntry { rank: number | null; handle: string | null; score: number; stars: number | null; mine: boolean }
export interface Board {
  level: Level; total: number; top: BoardEntry[]; around: BoardEntry[]; me: BoardEntry | null
  /** Compte connecté sans abonnement : sa partie Difficile gratuite du jour reste à jouer. */
  hard_trial_left?: boolean
}

/** Ligne affichée : un joueur, ou un saut (`more` places cachées, 0 si le nombre est inconnu à cause d'ex æquo). */
export type BoardRow = { kind: 'entry'; entry: BoardEntry } | { kind: 'gap'; more: number }

const AHEAD = 3
const BEHIND = 1

/**
 * Lignes d'un classement : les `head` premiers, puis, si le joueur est plus bas, un saut et ses voisins (quelques places
 * devant lui, une derrière). Les voisins viennent du top quand le joueur y est, sinon de `around`.
 */
export function boardRows(board: Board, head: number): BoardRow[] {
  const all = [...board.top, ...board.around]
  const shown = all.slice(0, head)
  const mine = all.findIndex(e => e.mine)
  const rows: BoardRow[] = shown.map(entry => ({ kind: 'entry', entry }))
  if (mine < head) return rows
  const near = all.slice(Math.max(head, mine - AHEAD), mine + BEHIND + 1)
  const last = shown[shown.length - 1]?.rank ?? 0
  const first = near[0].rank ?? 0
  const contiguous = all.indexOf(near[0]) === head && (head < board.top.length || first === last + 1)
  if (!contiguous) rows.push({ kind: 'gap', more: Math.max(0, first - last - 1) })
  return [...rows, ...near.map(entry => ({ kind: 'entry' as const, entry }))]
}

/** Score affiché : chrono en secondes au speedrun, points ailleurs. */
export function formatScore(level: Level, score: number): string {
  return isSpeedrun(level) ? `${(score / 1000).toFixed(2)} s` : score.toLocaleString()
}

/** Résumé d'un classement : le premier et le meilleur score du compte, null quand personne n'a encore joué. */
export function boardSummary(board: Board): { leader: { handle: string; score: string } | null; best: string | null } | null {
  const first = board.top[0]
  if (!first) return null
  const leader = first.handle && !first.mine ? { handle: first.handle, score: formatScore(board.level, first.score) } : null
  return { leader, best: board.me ? formatScore(board.level, board.me.score) : null }
}
