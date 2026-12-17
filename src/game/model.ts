/**
 * Note jouable du jeu : un instant, une hauteur à faire sonner, un poids pour choisir quoi garder, et `src`, son index
 * dans la liste du lecteur (les notes non retenues y restent jouées par l'app).
 */
export interface GameEvent { t: number; pitch: number; velocity: number; d: number; weight: number; src: number; lane?: number }

/** Tuile à toucher : un groupe de notes attaquées ensemble, posé sur un des couloirs. */
export interface Tap { t: number; lane: number; notes: GameEvent[] }

export type Level = 'easy' | 'normal' | 'hard'
export const LEVELS: Level[] = ['easy', 'normal', 'hard']
export const LANE_COUNT = 4

/** Écart minimal entre deux tuiles (secondes du morceau) : ce qui tombe plus près est joué par l'app. */
export const LEVEL_GAP: Record<Level, number> = { easy: 0.42, normal: 0.24, hard: 0.13 }

export const PERFECT = 0.07
export const GOOD = 0.14

export type Grade = 'perfect' | 'good' | 'miss'
const GRADE_CODE: Record<Grade, number> = { perfect: 1, good: 2, miss: 3 }
const POINTS = { perfect: 100, good: 60 }

/** Notes attaquées ensemble (accord, coups simultanés), à 20 ms près. */
function groups(events: GameEvent[]): GameEvent[][] {
  const out: GameEvent[][] = []
  for (const e of [...events].sort((a, b) => a.t - b.t)) {
    const last = out[out.length - 1]
    if (last && e.t - last[0].t < 0.02) last.push(e)
    else out.push([e])
  }
  return out
}

const weightOf = (g: GameEvent[]) => Math.max(...g.map(e => e.weight))
const top = (g: GameEvent[]) => Math.max(...g.map(e => e.pitch))

/**
 * Tuiles d'un morceau pour un niveau. Deux tuiles trop proches : la plus forte reste. Couloir donné par l'événement
 * (batterie : par famille d'élément), sinon par le contour de la mélodie : elle monte, la tuile va à droite.
 */
export function buildTaps(events: GameEvent[], level: Level): Tap[] {
  const gap = LEVEL_GAP[level]
  const kept: GameEvent[][] = []
  for (const g of groups(events)) {
    const last = kept[kept.length - 1]
    if (!last || g[0].t - last[0].t >= gap - 1e-6) { kept.push(g); continue }
    const before = kept[kept.length - 2]
    if (weightOf(g) > weightOf(last) && (!before || g[0].t - before[0].t >= gap - 1e-6)) kept[kept.length - 1] = g
  }
  const taps: Tap[] = []
  let lane = 1
  let prevTop = -1
  for (const g of kept) {
    const fixed = g.reduce((a, b) => (b.weight > a.weight ? b : a)).lane
    if (fixed !== undefined) lane = fixed
    else if (prevTop >= 0) lane = nextLane(lane, top(g) - prevTop)
    prevTop = top(g)
    taps.push({ t: g[0].t, lane, notes: g })
  }
  return taps
}

/** Pas d'un couloir à l'autre selon l'intervalle ; contre un bord, la tuile repart de l'autre côté. */
export function nextLane(lane: number, interval: number): number {
  if (interval === 0) return lane
  const step = Math.sign(interval) * (Math.abs(interval) >= 5 ? 2 : 1)
  const to = lane + step
  const edge = Math.min(LANE_COUNT - 1, Math.max(0, to))
  return edge !== lane ? edge : lane - Math.sign(interval)
}

/** Couloir d'un élément de batterie (couloirs de LANES) : pieds, caisse claire, toms, cymbales. */
export function drumLane(lane: number): number {
  if (lane === 0 || lane === 8) return 0
  if (lane === 3) return 1
  if (lane >= 4 && lane <= 6) return 2
  return 3
}

/** Poids d'un coup de batterie : la caisse claire et la grosse caisse passent avant le charleston. */
export function drumWeight(lane: number, velocity: number): number {
  const rank = lane === 3 ? 4 : lane === 8 ? 3 : lane >= 4 && lane <= 6 ? 2 : lane === 2 ? 2 : 1
  return rank * 1000 + velocity
}

export function multiplier(combo: number): number {
  return Math.min(4, 1 + Math.floor(combo / 10))
}

export function gradeOf(delta: number): Grade | null {
  const a = Math.abs(delta)
  if (a <= PERFECT) return 'perfect'
  if (a <= GOOD) return 'good'
  return null
}

export interface Judgement { index: number; grade: Grade; points: number }

/** Partie en cours : tuiles jugées, score, série. `marks[i]` : 0 à jouer, 1 parfait, 2 bien, 3 manqué. */
export class GameScore {
  marks: Uint8Array
  score = 0
  combo = 0
  bestCombo = 0
  perfect = 0
  good = 0
  miss = 0
  private nextOpen = 0
  private taps: Tap[]

  constructor(taps: Tap[]) {
    this.taps = taps
    this.marks = new Uint8Array(taps.length)
  }

  get done(): boolean {
    return this.perfect + this.good + this.miss === this.taps.length
  }

  /** Toucher d'un couloir à l'instant `now` : la plus ancienne tuile de ce couloir dans la fenêtre, sinon rien (la série casse). */
  touch(lane: number, now: number): Judgement | null {
    for (let i = this.nextOpen; i < this.taps.length && this.taps[i].t <= now + GOOD; i++) {
      const tap = this.taps[i]
      if (this.marks[i] || tap.lane !== lane) continue
      const grade = gradeOf(now - tap.t)
      if (!grade) continue
      return this.mark(i, grade)
    }
    this.combo = 0
    return null
  }

  /** Tuiles passées sans être touchées. */
  expire(now: number): Judgement[] {
    const out: Judgement[] = []
    while (this.nextOpen < this.taps.length && this.taps[this.nextOpen].t < now - GOOD) {
      if (!this.marks[this.nextOpen]) out.push(this.mark(this.nextOpen, 'miss'))
      this.nextOpen++
    }
    return out
  }

  accuracy(): number {
    const n = this.taps.length
    return n ? (this.perfect + 0.6 * this.good) / n : 0
  }

  stars(): number {
    return starsFor(this.accuracy())
  }

  private mark(i: number, grade: Grade): Judgement {
    this.marks[i] = GRADE_CODE[grade]
    if (grade === 'miss') {
      this.miss++
      this.combo = 0
      return { index: i, grade, points: 0 }
    }
    this[grade]++
    this.combo++
    this.bestCombo = Math.max(this.bestCombo, this.combo)
    const points = POINTS[grade] * multiplier(this.combo)
    this.score += points
    while (this.nextOpen < this.taps.length && this.marks[this.nextOpen]) this.nextOpen++
    return { index: i, grade, points }
  }
}

export function starsFor(accuracy: number): number {
  return accuracy >= 0.95 ? 3 : accuracy >= 0.8 ? 2 : accuracy >= 0.6 ? 1 : 0
}

/** Meilleurs scores gardés sur le téléphone, par morceau et niveau (`<id>:<niveau>`). */
export type Bests = Record<string, { score: number; stars: number }>

export function parseBests(raw: string | null): Bests {
  try {
    const v = JSON.parse(raw ?? '{}') as Record<string, unknown>
    const out: Bests = {}
    for (const [k, x] of Object.entries(v)) {
      const b = x as { score?: unknown; stars?: unknown }
      if (/^\d+:(easy|normal|hard)$/.test(k) && Number.isInteger(b?.score) && Number.isInteger(b?.stars)) out[k] = { score: b.score as number, stars: b.stars as number }
    }
    return out
  } catch {
    return {}
  }
}
