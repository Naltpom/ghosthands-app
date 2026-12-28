import type { Section } from '../lib/practice.ts'

/** Passage joué en boucle, de A à B. Sans passage, le morceau entier se joue une fois. */
export interface AB { a: number; b: number }
export interface Span { start: number; end: number; loop: boolean }

export const MIN_LOOP = 0.5
export const AUTO_STEP = 5
export const AUTO_MAX = 100

/** Passage de `a` à `b`, ou rien s'il couvre tout le morceau. */
export function passage(a: number, b: number, end: number): AB | null {
  return a <= 0 && b >= end ? null : { a, b }
}

/** Points où A et B s'accrochent : début du morceau, chaque mesure, chaque partie, fin. */
export function snapPoints(beats: number[], barLength: number, sections: Section[], end: number): number[] {
  const bars = beats.filter((t, i) => i % barLength === 0 && t < end)
  return [...new Set([0, ...bars, ...sections.map(s => s.start), end])].sort((x, y) => x - y)
}

/** Point le plus proche de `t` entre `lo` et `hi` ; `t` borné s'il n'y en a aucun. */
export function snapTo(points: number[], t: number, lo: number, hi: number): number {
  let best = -1
  for (const p of points) if (p >= lo && p <= hi && (best < 0 || Math.abs(p - t) < Math.abs(best - t))) best = p
  return best < 0 ? Math.min(hi, Math.max(lo, t)) : best
}

/** Point suivant (`dir` 1) ou précédent (`dir` -1) entre `lo` et `hi` ; `t` s'il n'y en a pas. */
export function stepTo(points: number[], t: number, dir: 1 | -1, lo: number, hi: number): number {
  const next = points.filter(p => p >= lo && p <= hi && (p - t) * dir > 0.01)
  return next.length === 0 ? t : dir > 0 ? next[0] : next[next.length - 1]
}

/** Hauteur de chaque barre de la frise (0 à 1) : la densité des notes, pour repérer les passages. */
export function density(times: number[], end: number, count: number): number[] {
  const bins = new Array<number>(count).fill(0)
  for (const t of times) if (t < end) bins[Math.floor((t / end) * count)]++
  const max = Math.max(1, ...bins)
  return bins.map(n => n / max)
}

/** Tempo auto : chaque tour de boucle joué sans arrêt du mode attente monte le tempo, un tour avec arrêts le baisse. */
export function nextTempo(pct: number, stops: number): number {
  if (stops === 0) return pct >= AUTO_MAX ? pct : Math.min(AUTO_MAX, pct + AUTO_STEP)
  return stops > 2 ? Math.max(10, pct - AUTO_STEP) : pct
}
