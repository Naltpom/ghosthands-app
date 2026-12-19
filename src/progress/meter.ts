/** Date locale du téléphone au format AAAA-MM-JJ : une série suit les journées de l'élève. */
export function localDay(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export interface Practice { seconds: number; tempo: number; fullPass: boolean }

const EDGE = 1

/** Temps réellement joué sur un écran (pauses exclues), meilleur tempo, et passage complet du morceau : lancé du début,
 * mené jusqu'à la fin sans boucle. */
export class PracticeMeter {
  private since: number | null = null
  private from = 0
  private rate = 1
  private loop = false
  private ms = 0
  private tempo = 0
  private full = false
  private readonly length: number

  constructor(length: number) { this.length = length }

  start(songPos: number, rate: number, loop: boolean, now = Date.now()): void {
    if (this.since !== null) this.stop(songPos, now)
    this.since = now
    this.from = songPos
    this.rate = rate
    this.loop = loop
    this.tempo = Math.max(this.tempo, Math.round(rate * 100))
  }

  stop(songPos: number, now = Date.now()): void {
    if (this.since === null) return
    this.ms += Math.max(0, now - this.since)
    if (!this.loop && this.from <= EDGE && songPos >= this.length - EDGE && this.length > 0) this.full ||= this.rate >= 1
    this.since = null
  }

  /** Ce qui a été joué depuis la dernière prise ; une séance en cours continue de compter ensuite. */
  take(songPos: number, now = Date.now()): Practice {
    const running = this.since !== null
    if (running) this.stop(songPos, now)
    const out = { seconds: Math.round(this.ms / 1000), tempo: this.tempo || 100, fullPass: this.full }
    this.ms = 0
    this.full = false
    this.tempo = running ? Math.round(this.rate * 100) : 0
    if (running) { this.since = now; this.from = songPos }
    return out
  }
}
