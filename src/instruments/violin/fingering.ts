import { chords, type Note } from '../common/notes.ts'
import { FINGER, GESTURE, ROW, STOP } from '../strings/model.ts'

/** Doigt selon les demi-tons au-dessus de la main : la main en première position est à 0, en troisième à 3. */
const FINGERS = [0, 1, 1, 2, 2, 3, 4, 4]
const REACH = FINGERS.length - 1
/** Au-delà de tout ce qui se joue : choisi seulement quand rien d'autre n'existe. */
const UNPLAYABLE = 50
const LITTLE_FINGER = 1
const AWAY = 1
const HIGH = 0.1
const SHIFT = 1.2
const SHIFT_STEP = 0.25
const CROSS = 0.3

/** Une façon de jouer un accord ou une note : la main, et la place [rangée, demi-tons, doigt] de chaque note. */
interface Grip { hand: number; places: number[][]; cost: number }

function noteCost(stop: number, hand: number): number {
  if (stop === 0) return hand > 0 ? 0.3 : 0
  const reach = stop - hand
  if (reach < 1 || reach > REACH) return UNPLAYABLE + Math.max(1 - reach, reach - REACH)
  return reach >= 6 ? LITTLE_FINGER : 0
}

/** Deux notes à la fois : cordes voisines, un doigt par note, ou un seul à plat sur une quinte. */
function pairCost(a: number[], b: number[]): number {
  const apart = Math.abs(a[ROW] - b[ROW]) - 1
  const clash = a[FINGER] > 0 && a[FINGER] === b[FINGER] && (a[STOP] !== b[STOP] || apart > 0)
  return apart * CROSS + (clash ? UNPLAYABLE : 0)
}

/** Cordes possibles d'une note : celle de la partition si elle la donne, sinon toutes celles où elle tient sur le manche. */
function rowsOf(n: Note, open: number[], maxStop: number): number[] {
  if (n.place.length) return [n.place[ROW]]
  return open.flatMap((o, row) => (n.pitch >= o && n.pitch - o <= maxStop ? [row] : []))
}

function gripsOf(notes: { pitch: number; rows: number[] }[], open: number[], maxStop: number): Grip[] {
  const grips: Grip[] = []
  for (let hand = 0; hand <= maxStop - REACH; hand++) {
    let found: Grip[] = [{ hand, places: [], cost: hand && AWAY + hand * HIGH }]
    for (const { pitch, rows } of notes) {
      found = found.flatMap(g => rows.flatMap(row => {
        const stop = pitch - open[row]
        if (g.places.some(p => p[ROW] === row)) return []
        const place = [row, stop, FINGERS[stop && Math.min(REACH, Math.max(1, stop - hand))]]
        return [{ hand, places: [...g.places, place], cost: g.places.reduce((c, p) => c + pairCost(p, place), g.cost + noteCost(stop, hand)) }]
      }))
    }
    if (notes.length > 1 && found.length) found = [found.reduce((a, b) => (b.cost < a.cost ? b : a))]
    grips.push(...found)
  }
  const playable = grips.filter(g => g.cost < UNPLAYABLE)
  return playable.length ? playable : grips
}

function moveCost(from: Grip, to: Grip): number {
  const shift = Math.abs(from.hand - to.hand)
  return (shift && SHIFT + shift * SHIFT_STEP) + Math.abs(from.places[0][ROW] - to.places[0][ROW]) * CROSS
}

/** Corde et doigt des notes sans doigt : le chemin le plus facile pour la main gauche sur tout le morceau. Une note
 * sans corde libre reste sans place. */
export function fingerViolin(notes: Note[], open: number[], maxStop: number): void {
  const known = new Map<string, Grip[]>()
  const steps: { notes: Note[]; grips: Grip[]; costs: number[]; from: number[] }[] = []
  const missing = notes.filter(n => !n.backing && !(n.place[FINGER] >= 0)).map(note => ({ note, t: note.t, pitch: note.pitch, rows: rowsOf(note, open, maxStop) }))
  for (const group of chords(missing.filter(m => m.rows.length))) {
    const todo = [...group].sort((a, b) => b.pitch - a.pitch)
    let grips: Grip[] = []
    while (todo.length) {
      const key = todo.map(m => `${m.pitch}:${m.rows}`).join()
      grips = known.get(key) ?? (todo.length > open.length ? [] : gripsOf(todo, open, maxStop))
      known.set(key, grips)
      if (grips.length) break
      todo.pop()
    }
    if (!grips.length) continue
    const last = steps[steps.length - 1]
    const from = grips.map(g => (last ? argMin(last.grips.map((p, i) => last.costs[i] + moveCost(p, g))) : -1))
    const costs = grips.map((g, i) => g.cost + (last ? last.costs[from[i]] + moveCost(last.grips[from[i]], g) : 0))
    steps.push({ notes: todo.map(m => m.note), grips, costs, from })
  }
  let at = steps.length ? argMin(steps[steps.length - 1].costs) : -1
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i]
    step.notes.forEach((n, j) => { n.place = [...step.grips[at].places[j], n.place[GESTURE] ?? 0] })
    at = step.from[at]
  }
}

function argMin(costs: number[]): number {
  let best = 0
  for (let i = 1; i < costs.length; i++) if (costs[i] < costs[best]) best = i
  return best
}
