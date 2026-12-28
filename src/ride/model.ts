import type { Note } from '../instruments/common/notes.ts'
import { handIndex, isBlack, keyPos } from '../instruments/piano/model.ts'
import { FINGER, GESTURE, heldDurations, ROW, STOP } from '../instruments/strings/model.ts'
import { LIMBS, type Hit } from '../lib/practice.ts'

/** Notes d'un morceau pour la vue parcours : tableaux parallèles, triés par début de note. */
export interface RideTrack {
  ts: number[]
  ds: number[]
  maxD: number
  /** Couloir (batterie : KICK pour la barre), rangée de la corde, ou position de la touche en largeurs de blanche. */
  xs: number[]
  /** Qui joue : membre, main ou partie, dans l'ordre du masque des parties actives. */
  parts: number[]
  /** Teinte de la note dans la palette de son instrument. */
  hues: number[]
  labels: string[]
  /** Hauteur MIDI, au piano. */
  pitches: number[]
  /** Cordes : demi-tons au-dessus de la corde à vide, et doigt. Piano : 1 sur une touche noire. */
  stops: number[]
  fingers: number[]
  /** Violon : place de l'archet au début et à la fin de la note, de -1 (talon) à 1 (pointe). */
  bows: [number, number][]
  /** Batterie : coups de chaque main, pour ses baguettes. */
  sticks: { ts: number[]; lanes: number[] }[]
}

export const DRUM_LANES = 7
export const KICK = 7
/** Couloirs de la batterie : ceux des vidéos (charley, crash, caisse claire, toms, basse, ride). Le charley au pied y rejoint le charley. */
export const rideLane = (lane: number): number => (lane === 8 ? KICK : Math.max(0, lane - 1))

const EMPTY: RideTrack = { ts: [], ds: [], maxD: 0, xs: [], parts: [], hues: [], labels: [], pitches: [], stops: [], fingers: [], bows: [], sticks: [] }
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const longest = (ds: number[]) => Math.min(12, ds.reduce((m, d) => Math.max(m, d), 0))

export function drumRide(hits: Hit[]): RideTrack {
  const xs = hits.map(h => rideLane(h.lane))
  return {
    ...EMPTY, ts: hits.map(h => h.t), ds: hits.map(() => 0), xs, parts: hits.map(h => LIMBS.indexOf(h.limb)), hues: xs,
    sticks: ['LH', 'RH'].map(limb => {
      const mine = hits.filter(h => h.limb === limb && h.lane > 0 && h.lane < 8)
      return { ts: mine.map(h => h.t), lanes: mine.map(h => rideLane(h.lane)) }
    }),
  }
}

export function pianoRide(notes: Note[]): RideTrack {
  const shown = notes.filter(n => !n.backing)
  const ds = shown.map(n => n.d)
  const parts = shown.map(n => handIndex(n.part))
  return {
    ...EMPTY, ts: shown.map(n => n.t), ds, maxD: longest(ds), xs: shown.map(n => keyPos(n.pitch)), parts, hues: parts.map(p => Math.max(0, p)),
    pitches: shown.map(n => n.pitch), labels: shown.map(n => (n.place[0] > 0 ? String(n.place[0]) : '')), stops: shown.map(n => (isBlack(n.pitch) ? 1 : 0)),
  }
}

/** Guitare (case écrite sur la note) ou violon (nom de la note, archet). */
export function stringRide(notes: Note[], parts: string[], frets: boolean): RideTrack {
  const shown = notes.filter(n => !n.backing && n.place.length >= 4)
  const ds = heldDurations(shown)
  return {
    ...EMPTY, ts: shown.map(n => n.t), ds, maxD: longest(ds), xs: shown.map(n => n.place[ROW]), parts: shown.map(n => parts.indexOf(n.part)),
    hues: shown.map(n => n.place[ROW]), labels: shown.map(n => (frets ? String(n.place[STOP]) : NAMES[n.pitch % 12])),
    stops: shown.map(n => n.place[STOP]), fingers: shown.map(n => n.place[FINGER]), bows: frets ? [] : bowTravel(shown, ds),
  }
}

/** Trajet de l'archet : chaque note le tire ou le pousse selon sa durée, sans dépasser ses bouts. */
export function bowTravel(notes: Note[], ds: number[]): [number, number][] {
  let at = 0
  return notes.map((n, i) => {
    const from = at
    const reach = Math.min(1.3, Math.max(0.22, ds[i] * 0.75))
    at = Math.min(1, Math.max(-1, from + (n.place[GESTURE] < 0 ? -reach : reach)))
    return [from, at]
  })
}
