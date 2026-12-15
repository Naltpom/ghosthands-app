import { buildHits, LIMBS, type NoteRow } from './practice.ts'

/** Une note de pochette : couloir 0 à 3 (membres, ou quart de tessiture), hauteur 0 (haut) à 1 (bas). */
export interface CoverNote { lane: number; y: number }

const ODDS = [0.3, 0.55, 0.16, 0.28]

/** Motif stable tiré de l'identifiant, pour la liste du catalogue qui n'a pas les notes. */
export function seededCover(seed: number, rows: number): CoverNote[] {
  let x = (Math.abs(Math.floor(seed)) * 9301 + 49297) % 233280
  const out: CoverNote[] = []
  for (let r = 0; r < rows; r++) {
    for (let lane = 0; lane < 4; lane++) {
      x = (x * 9301 + 49297) % 233280
      if (x / 233280 < ODDS[lane]) out.push({ lane, y: r / rows })
    }
  }
  return out
}

/** Les notes d'une fenêtre du morceau, qui tombent : la plus tardive en haut. Batterie par membre, sinon par tessiture. */
export function notesCover(notes: NoteRow[], drums: boolean, start: number, span: number): CoverNote[] {
  const inWindow = (t: number) => t >= start && t < start + span
  let points: { t: number; lane: number }[]
  if (drums) {
    points = buildHits(notes).filter(h => inWindow(h.t)).map(h => ({ t: h.t, lane: LIMBS.indexOf(h.limb) }))
  } else {
    const rows = notes.filter(n => inWindow(n[0]))
    const pitches = rows.map(n => n[2]).sort((a, b) => a - b)
    const cut = [0.25, 0.5, 0.75].map(q => pitches[Math.floor(q * (pitches.length - 1))] ?? 0)
    points = rows.map(n => ({ t: n[0], lane: cut.filter(c => n[2] > c).length }))
  }
  const seen = new Set<string>()
  const out: CoverNote[] = []
  for (const p of points) {
    const y = Math.round((1 - (p.t - start) / span) * 40) / 40
    const key = `${p.lane}:${y}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push({ lane: p.lane, y })
  }
  return out
}
