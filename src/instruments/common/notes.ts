import type { Key } from '../../lib/i18n.ts'
import type { NoteRow } from '../../lib/practice.ts'

/** Note d'un instrument à hauteur. `part` : qui la joue (main, voix) ; `backing` : accompagnement, jamais à l'élève. */
export interface Note {
  t: number
  d: number
  pitch: number
  velocity: number
  part: string
  backing: boolean
  /** Placement propre à l'instrument (doigt, corde, case…), complété par son modèle quand l'API n'en donne pas. */
  place: number[]
}

/** Paramètres d'un libellé (« Main gauche {n} »). */
export type LabelParams = Record<string, string | number>

/** Qui joue : une main, une voix, avec sa couleur. */
export interface Part { id: string; label: Key; params?: LabelParams; color: string }

/** Ce que l'élève choisit de jouer : un groupe de parties. */
export interface PartMode { id: string; label: Key; params?: LabelParams; parts: string[] }

export function placeOf(row: NoteRow): number[] | null {
  const p = row[6]
  return Array.isArray(p) ? p : null
}

export function readNotes(rows: NoteRow[], partOf: (row: NoteRow) => string): Note[] {
  return rows
    .map(row => ({ t: row[0], d: row[1], pitch: row[2], velocity: row[3], part: partOf(row), backing: row[5] !== 1, place: placeOf(row) ?? [] }))
    .sort((a, b) => a.t - b.t || a.pitch - b.pitch)
}

/** Notes attaquées ensemble (accord), à 20 ms près. */
export function chords<T extends { t: number }>(notes: T[]): T[][] {
  const out: T[][] = []
  for (const n of notes) {
    const last = out[out.length - 1]
    if (last && n.t - last[0].t < 0.02) last.push(n)
    else out.push([n])
  }
  return out
}

/** Plus longue note : borne la recherche des notes encore tenues à un instant donné. */
export function longest(notes: { d: number }[]): number {
  let m = 0
  for (const n of notes) if (n.d > m) m = n.d
  return m
}
