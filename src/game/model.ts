/**
 * Note jouable du jeu : un instant, une hauteur à faire sonner, un poids pour choisir quoi garder, et `src`, son index
 * dans la liste du lecteur (les notes non retenues y restent jouées par l'app).
 */
export interface GameEvent { t: number; pitch: number; velocity: number; d: number; weight: number; src: number; lane?: number }

/** Tuile à toucher : un groupe de notes attaquées ensemble, posé sur un des couloirs ; `d` > 0 : note à tenir. */
export interface Tap { t: number; lane: number; d: number; notes: GameEvent[] }

export type Level = 'easy' | 'normal' | 'hard' | 'deathmatch' | 'speedrun' | 'slide' | 'slide3' | 'slide4' | 'slide_death' | 'slide_speed'
export const TILES: Level[] = ['easy', 'normal', 'hard', 'deathmatch', 'speedrun']
/** Mêmes niveaux en Glisse, dans l'ordre des tuiles : 2, 3, puis 4 mains. */
export const SLIDES: Level[] = ['slide', 'slide3', 'slide4', 'slide_death', 'slide_speed']
export const LEVELS: Level[] = [...TILES, ...SLIDES]

export const isSlide = (level: Level): boolean => SLIDES.includes(level)
export const isHard = (level: Level): boolean => level === 'hard' || level === 'slide4'
export const isSpeedrun = (level: Level): boolean => level === 'speedrun' || level === 'slide_speed'
/** Le même niveau, en Glisse ou en Tuiles. */
export const switchTo = (level: Level, slide: boolean): Level =>
  (slide ? SLIDES : TILES)[(isSlide(level) ? SLIDES : TILES).indexOf(level)]
export const LANE_COUNT = 4

/**
 * Règles d'un mode. `gap` : écart minimal entre deux tuiles (secondes du morceau), ce qui tombe plus près est joué par
 * l'app ; `chords` : deux tuiles à la fois ; `overlap` : des tuiles pendant une note tenue ; `suddenDeath` : une erreur
 * termine la partie ; `lanes` : nombre de couloirs ; `chordGap` : écart minimal entre deux accords.
 */
export interface LevelRule {
  gap: number; holds: boolean; chords: boolean; overlap: boolean; suddenDeath: boolean; lanes?: number; chordGap?: number
}
const SLIDE_HARD: LevelRule = { gap: 0.2, holds: true, chords: true, overlap: true, suddenDeath: false, lanes: 4, chordGap: 0.9 }
export const RULES: Record<Level, LevelRule> = {
  slide: { gap: 0.3, holds: true, chords: true, overlap: true, suddenDeath: false, lanes: 2, chordGap: 1.6 },
  slide3: { gap: 0.25, holds: true, chords: true, overlap: true, suddenDeath: false, lanes: 3, chordGap: 1.2 },
  slide4: SLIDE_HARD,
  slide_death: { ...SLIDE_HARD, suddenDeath: true },
  slide_speed: { gap: 0, holds: false, chords: false, overlap: false, suddenDeath: false },
  easy: { gap: 0.42, holds: true, chords: false, overlap: false, suddenDeath: false },
  normal: { gap: 0.24, holds: true, chords: false, overlap: false, suddenDeath: false },
  hard: { gap: 0.16, holds: true, chords: true, overlap: true, suddenDeath: false },
  deathmatch: { gap: 0.16, holds: true, chords: true, overlap: true, suddenDeath: true },
  speedrun: { gap: 0, holds: false, chords: false, overlap: false, suddenDeath: false },
}

export const lanesOf = (level: Level): number => RULES[level].lanes ?? LANE_COUNT

/** Durée à partir de laquelle une note devient une tuile à tenir. */
export const HOLD_MIN = 0.6
export const SPEEDRUN_TILES = 100
export const SPEEDRUN_PENALTY_MS = 1000

export const PERFECT = 0.08
export const GOOD = 0.18

export type Grade = 'perfect' | 'good' | 'miss' | 'hold' | 'broken'
/** Note d'une tuile : 0 à jouer, 1 parfait, 2 bien, 3 manqué, 4 note tenue lâchée trop tôt. */
const MARK: Record<Grade, number> = { perfect: 1, good: 2, miss: 3, hold: 0, broken: 4 }
const POINTS = { perfect: 100, good: 60, hold: 50 }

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
const heaviest = (g: GameEvent[]) => g.reduce((a, b) => (b.weight > a.weight ? b : a))

/**
 * Tuiles d'un morceau pour un mode. Deux groupes trop proches : le plus fort reste. Couloir donné par l'événement
 * (batterie : par famille d'élément), sinon par le contour de la mélodie : elle monte, la tuile va à droite. Jamais plus
 * de deux doigts à la fois, un par moitié d'écran : les deux tuiles d'un accord, comme une touche pendant une note
 * tenue, tombent l'une à gauche, l'autre à droite (un pouce chacune).
 */
export function buildTaps(events: GameEvent[], level: Level): Tap[] {
  const rule = RULES[level]
  const kept: GameEvent[][] = []
  for (const g of groups(events)) {
    const last = kept[kept.length - 1]
    if (!last || g[0].t - last[0].t >= rule.gap - 1e-6) { kept.push(g); continue }
    const before = kept[kept.length - 2]
    if (weightOf(g) > weightOf(last) && (!before || g[0].t - before[0].t >= rule.gap - 1e-6)) kept[kept.length - 1] = g
  }
  const list = isSpeedrun(level) ? kept.slice(0, SPEEDRUN_TILES) : kept
  const taps: Tap[] = []
  let lane = 1
  let prevTop = -1
  let holdEnd = -1
  let holdLane = -1
  let lastChord = -Infinity
  let same = 0
  const lanes = lanesOf(level)
  /** Deux couloirs que le même pouce devrait jouer ; à trois, celui du milieu va aux deux. */
  const clash = (a: number, b: number) => (lanes === 3 ? a === b : a < lanes / 2 === b < lanes / 2)
  /** Couloir de l'autre pouce. */
  const other = (l: number) => (lanes === 3 ? (l === 2 ? 0 : 2) : (l + lanes / 2) % lanes)
  list.forEach((g, i) => {
    const head = heaviest(g)
    const from = lane
    if (head.lane !== undefined) lane = head.lane % lanes
    else if (prevTop >= 0) lane = lanes === 2 ? nextSide(lane, head.pitch - prevTop) : nextLane(lane, head.pitch - prevTop, lanes)
    if (lanes === 2) {
      same = lane === from ? same + 1 : 1
      if (same > SAME_SIDE_MAX) { lane = other(lane); same = 1 }
    }
    prevTop = head.pitch
    const t = g[0].t
    const during = t < holdEnd - 1e-6
    const at = during && clash(lane, holdLane) ? other(lane) : lane
    const others = g.filter(e => e !== head && e.pitch !== head.pitch)
    const chord = rule.chords && !during && others.length > 0 && t - lastChord >= (rule.chordGap ?? 0)
    if (chord) lastChord = t
    const next = list[i + 1]?.[0].t ?? Infinity
    const room = rule.overlap ? head.d : Math.min(head.d, next - t - 0.12)
    const d = rule.holds && !during && room >= HOLD_MIN ? room : 0
    if (d) { holdEnd = t + d; holdLane = at }
    if (chord) {
      taps.push({ t, lane: at, d, notes: g.filter(e => !others.includes(e)) })
      taps.push({ t, lane: other(at), d: 0, notes: others })
    } else taps.push({ t, lane: at, d, notes: g })
  })
  return taps
}

/** Deux couloirs : la mélodie monte à droite, descend à gauche, et change de main plutôt que d'insister. */
const SAME_SIDE_MAX = 2
const nextSide = (lane: number, interval: number) => (interval > 0 ? 1 : interval < 0 ? 0 : lane)

/** Pas d'un couloir à l'autre selon l'intervalle ; contre un bord, la tuile repart de l'autre côté. */
export function nextLane(lane: number, interval: number, lanes = LANE_COUNT): number {
  if (interval === 0) return lane
  const step = Math.sign(interval) * (Math.abs(interval) >= 5 ? 2 : 1)
  const to = lane + step
  const edge = Math.min(lanes - 1, Math.max(0, to))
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

export function gradeOf(delta: number): 'perfect' | 'good' | null {
  const a = Math.abs(delta)
  if (a <= PERFECT) return 'perfect'
  if (a <= GOOD) return 'good'
  return null
}

export interface Judgement { index: number; grade: Grade; points: number }

/** Partie en rythme : tuiles jugées, notes tenues en cours, score, série. `marks[i]` : voir MARK. */
export class GameScore {
  marks: Uint8Array
  score = 0
  combo = 0
  bestCombo = 0
  perfect = 0
  good = 0
  miss = 0
  /** Mort subite : la partie s'est arrêtée sur une erreur. */
  dead = false
  private nextOpen = 0
  private taps: Tap[]
  private rule: LevelRule
  /** Note tenue en cours par couloir. */
  private holding = new Map<number, number>()

  constructor(taps: Tap[], level: Level) {
    this.taps = taps
    this.rule = RULES[level]
    this.marks = new Uint8Array(taps.length)
  }

  get done(): boolean {
    return this.dead || (this.perfect + this.good + this.miss === this.taps.length && !this.holding.size)
  }

  /**
   * Doigt posé sur un couloir : la plus ancienne tuile de ce couloir dans la fenêtre, sinon une erreur (la série casse).
   * Avant la première tuile, rien à rater : un second appui sur « Jouer » finirait la mort subite avant qu'elle commence.
   */
  touch(lane: number, now: number): Judgement | null {
    if (this.dead || !this.taps.length || now < this.taps[0].t - GOOD) return null
    for (let i = this.nextOpen; i < this.taps.length && this.taps[i].t <= now + GOOD; i++) {
      const tap = this.taps[i]
      if (this.marks[i] || tap.lane !== lane) continue
      const grade = gradeOf(now - tap.t)
      if (!grade) continue
      if (tap.d > 0) this.holding.set(lane, i)
      return this.mark(i, grade)
    }
    this.fault()
    return null
  }

  /** Doigt levé : une note tenue lâchée avant sa fin est cassée. */
  release(lane: number, now: number): Judgement | null {
    const i = this.holding.get(lane)
    if (i === undefined || this.dead) return null
    this.holding.delete(lane)
    const tap = this.taps[i]
    if (now >= tap.t + tap.d - GOOD) return this.held(i)
    this.marks[i] = MARK.broken
    this.fault()
    return { index: i, grade: 'broken', points: 0 }
  }

  /** Tuiles passées sans être touchées, notes tenues arrivées au bout. */
  expire(now: number): Judgement[] {
    const out: Judgement[] = []
    if (this.dead) return out
    for (const [lane, i] of this.holding) {
      if (now < this.taps[i].t + this.taps[i].d) continue
      this.holding.delete(lane)
      out.push(this.held(i))
    }
    while (this.nextOpen < this.taps.length && this.taps[this.nextOpen].t < now - GOOD) {
      if (!this.marks[this.nextOpen]) out.push(this.mark(this.nextOpen, 'miss'))
      this.nextOpen++
      if (this.dead) break
    }
    return out
  }

  accuracy(): number {
    const n = this.taps.length
    return n ? (this.perfect + 0.6 * this.good) / n : 0
  }

  stars(): number {
    return this.dead ? 0 : starsFor(this.accuracy())
  }

  private fault(): void {
    this.combo = 0
    if (this.rule.suddenDeath) this.dead = true
  }

  private held(i: number): Judgement {
    const points = POINTS.hold * multiplier(this.combo)
    this.score += points
    return { index: i, grade: 'hold', points }
  }

  private mark(i: number, grade: 'perfect' | 'good' | 'miss'): Judgement {
    this.marks[i] = MARK[grade]
    if (grade === 'miss') {
      this.miss++
      this.fault()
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

/** Speedrun : les tuiles descendent une à une au toucher, le chrono compte ; une erreur ajoute une seconde. */
export class Speedrun {
  index = 0
  penalties = 0
  marks: Uint8Array
  private taps: Tap[]

  constructor(taps: Tap[]) {
    this.taps = taps
    this.marks = new Uint8Array(taps.length)
  }

  get done(): boolean {
    return this.index >= this.taps.length
  }

  touch(lane: number): boolean {
    if (this.done) return false
    if (this.taps[this.index].lane !== lane) { this.penalties++; return false }
    this.marks[this.index++] = MARK.perfect
    return true
  }

  timeMs(elapsedMs: number): number {
    return Math.round(elapsedMs + this.penalties * SPEEDRUN_PENALTY_MS)
  }
}

export function starsFor(accuracy: number): number {
  return accuracy >= 0.95 ? 3 : accuracy >= 0.8 ? 2 : accuracy >= 0.6 ? 1 : 0
}


/** Meilleurs scores gardés sur le téléphone, par morceau et mode (`<id>:<mode>`). */
export type Bests = Record<string, { score: number; stars: number }>

/** Fiche ou publication (et sa piste), puis le mode. */
const BEST_KEY = new RegExp(`^(\\d+|post-\\d+(-\\d+)?):(${LEVELS.join('|')})$`)

export function parseBests(raw: string | null): Bests {
  try {
    const v = JSON.parse(raw ?? '{}') as Record<string, unknown>
    const out: Bests = {}
    for (const [k, x] of Object.entries(v)) {
      const b = x as { score?: unknown; stars?: unknown }
      if (BEST_KEY.test(k) && Number.isInteger(b?.score) && Number.isInteger(b?.stars)) out[k] = { score: b.score as number, stars: b.stars as number }
    }
    return out
  } catch {
    return {}
  }
}
