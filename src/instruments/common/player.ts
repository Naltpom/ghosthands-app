import { AudioContext, type AudioBuffer, type AudioBufferSourceNode } from 'react-native-audio-api'
import { closeGate, dropEnded, openGate, outputBus, tooLate, type Sounding } from '../../lib/audioOut'
import { countInTimes, type CountIn } from '../../lib/countin'
import { firstAt } from '../../lib/practice'
import type { Note } from './notes'

/** Banque d'échantillons : une note toutes les `step` demi-tons à partir de `low`, transposée à la lecture. */
export interface SampleBank { low: number; step: number; files: number[]; release: number; gain: number }

export interface PlayOptions {
  from: number
  loopStart: number
  to: number
  rate: number
  muted: string[]
  metronome: boolean
  loop: boolean
  /** Fin d'une boucle avec blanc : l'appelant relance lui-même (affichage, tempo) ; sans lui, le lecteur reprend seul. */
  onLoop?: () => void
  /** Boucle sans blanc : la reprise est programmée sur l'horloge audio, juste après la fin. */
  gapless?: boolean
  /** Une mesure de clics avant le départ, à ce départ seulement (ni aux boucles, ni après un déplacement). */
  countIn?: CountIn
  /** Accompagnement d'un autre lecteur : il attend le même décompte sans en jouer les clics. */
  quiet?: boolean
}

const CLICK = require('../../../assets/drums/76.wav')
const LOOKAHEAD = 0.2
const TICK_MS = 40
const BACKING_GAIN = 0.45

interface Voice extends Sounding { source: AudioBufferSourceNode; pitch: number; hit: boolean }

/** Échantillon d'une case de la banque et la note où il sonne juste. */
interface Sample { buffer: AudioBuffer; root: number }

/**
 * Décode une banque ; une case dont le fichier ne se décode pas prend l'échantillon voisin le plus proche, pour
 * qu'un seul son raté ne bloque pas tout le morceau.
 */
async function decodeBank(ctx: AudioContext, bank: SampleBank): Promise<Sample[]> {
  const decoded = await Promise.all(bank.files.map(f => ctx.decodeAudioData(f).catch(() => null)))
  const ok = decoded.flatMap((buffer, i) => (buffer ? [{ buffer, root: bank.low + i * bank.step }] : []))
  if (!ok.length) throw new Error('no sample decoded')
  return decoded.map((_, i) => {
    const pitch = bank.low + i * bank.step
    return ok.reduce((best, s) => (Math.abs(s.root - pitch) < Math.abs(best.root - pitch) ? s : best))
  })
}

/**
 * Lecteur d'un instrument à hauteur : chaque note est programmée sur l'horloge audio un peu en avance ; les notes
 * qui sonnent encore sont coupées en douceur à la pause.
 */
export class NotePlayer {
  private ctx = new AudioContext()
  private bus = outputBus(this.ctx)
  private out = openGate(this.ctx, this.bus)
  private buffers: Sample[] = []
  private backingBuffers: Sample[] = []
  private click: AudioBuffer | null = null
  private voices: Voice[] = []
  private clicks: Sounding[] = []
  private timer: ReturnType<typeof setInterval> | null = null
  private opts: PlayOptions | null = null
  private startCtx = 0
  private startSong = 0
  private nextNote = 0
  private nextBeat = 0
  private scheduledTo = 0

  constructor(private notes: Note[], private beats: number[], private bank: SampleBank, private backing: SampleBank,
    private endOf: (n: Note) => number = n => n.t + n.d) {}

  async load(): Promise<void> {
    ;[this.buffers, this.backingBuffers, this.click] = await Promise.all([
      decodeBank(this.ctx, this.bank), this.backing === this.bank ? Promise.resolve([]) : decodeBank(this.ctx, this.backing),
      this.ctx.decodeAudioData(CLICK).catch(() => null),
    ])
    if (this.backing === this.bank) this.backingBuffers = this.buffers
  }

  /** Autre jeu d'échantillons ; les notes suivantes le prennent, celles qui sonnent finissent avec l'ancien. */
  async setBank(bank: SampleBank): Promise<void> {
    if (bank === this.bank) return
    const buffers = bank === this.backing ? this.backingBuffers : await decodeBank(this.ctx, bank)
    this.bank = bank
    this.buffers = buffers
  }

  get playing(): boolean {
    return this.timer !== null
  }

  songTime(): number {
    if (!this.opts || !this.timer) return this.startSong
    return this.startSong + (this.ctx.currentTime - this.startCtx) * this.opts.rate
  }

  clock(): { wallMs: number; song: number; rate: number } {
    return { wallMs: Date.now(), song: this.songTime(), rate: this.opts && this.timer ? this.opts.rate : 0 }
  }

  async play(opts: PlayOptions): Promise<void> {
    this.stop()
    await this.ctx.resume()
    this.opts = { ...opts, countIn: undefined }
    this.startSong = opts.from
    const lead = countInTimes(opts.countIn, this.ctx.currentTime + 0.08, opts.rate)
    if (!opts.quiet) for (const when of lead.clicks) this.clickAt(when, 0.8)
    this.startCtx = this.ctx.currentTime + 0.08 + lead.lead
    this.nextNote = firstAt(this.notes, opts.from)
    this.nextBeat = firstAt(this.beats.map(t => ({ t })), opts.from)
    this.scheduledTo = opts.from
    this.timer = setInterval(() => this.tick(), TICK_MS)
    this.tick()
  }

  stop(): void {
    if (!this.timer) return
    this.startSong = this.songTime()
    clearInterval(this.timer)
    this.timer = null
    this.silence()
  }

  seek(song: number): void {
    const wasPlaying = this.playing
    const opts = this.opts
    this.stop()
    this.startSong = song
    if (wasPlaying && opts) void this.play({ ...opts, from: song })
  }

  /** Nouvelles notes pendant la lecture (éditeur) : ce qui est déjà programmé reste, la suite suit la nouvelle grille. */
  update(notes: Note[], beats: number[], to?: number): void {
    this.notes = notes
    this.beats = beats
    if (this.opts && to !== undefined) this.opts = { ...this.opts, to }
    this.nextNote = firstAt(notes, this.scheduledTo)
    this.nextBeat = firstAt(beats.map(t => ({ t })), this.scheduledTo)
  }

  /**
   * Une note tout de suite (essai d'un son, toucher du jeu) : sans attente quand le contexte tourne déjà, et la même
   * note frappée juste avant s'efface pour ne pas s'empiler. `song` : la note attend cette heure du morceau.
   */
  async hit(pitch: number, velocity: number, d = 0.6, song?: number): Promise<void> {
    if (this.ctx.state !== 'running') await this.ctx.resume()
    const now = this.ctx.currentTime
    const start = this.hitAt(song)
    for (const v of this.voices) {
      if (v.hit && v.pitch === pitch && v.end > start) this.fade(v, start, 0.02, 0.1)
    }
    this.voices = dropEnded(this.voices, now)
    this.voiceAt({ t: 0, d, pitch, velocity, part: '', backing: false, place: [] }, start, start + d, true)
  }

  /** Coupe tout ce qui sonne ou est déjà programmé, lecture comprise (relance d'une partie). */
  cut(): void {
    this.stop()
    closeGate(this.ctx, this.out)
    this.out = openGate(this.ctx, this.bus)
    this.voices = []
    this.clicks = []
  }

  release(): void {
    this.stop()
    void this.ctx.close()
  }

  private silence(): void {
    const now = this.ctx.currentTime
    for (const v of this.voices) this.fade(v, now, 0.03, 0.15)
  }

  /** Éteint une voix en douceur ; elle reste suivie jusqu'à sa fin, pour être débranchée. */
  private fade(v: Voice, now: number, tau: number, length: number): void {
    v.gain.gain.cancelScheduledValues(now)
    v.gain.gain.setTargetAtTime(0, now, tau)
    v.source.stop(now + length)
    v.end = now + length
    v.hit = false
  }

  private at(song: number): number {
    return this.startCtx + (song - this.startSong) / (this.opts?.rate ?? 1)
  }

  /** Instant audio d'un toucher : à l'heure `song` de sa note s'il la devance, sinon tout de suite. */
  private hitAt(song?: number): number {
    const now = this.ctx.currentTime
    return song === undefined || !this.timer ? now : Math.max(now, this.at(song))
  }

  private voice(n: Note): void {
    const now = this.ctx.currentTime
    if (tooLate(this.at(n.t), now)) return
    const start = Math.max(this.at(n.t), now)
    this.voiceAt(n, start, Math.max(start + 0.05, this.at(this.endOf(n))))
  }

  private voiceAt(n: Note, start: number, end: number, hit = false): void {
    const bank = n.backing ? this.backing : this.bank
    const buffers = n.backing ? this.backingBuffers : this.buffers
    if (!buffers.length) return
    const idx = Math.min(buffers.length - 1, Math.max(0, Math.round((n.pitch - bank.low) / bank.step)))
    const source = this.ctx.createBufferSource()
    const gain = this.ctx.createGain()
    source.buffer = buffers[idx].buffer
    source.playbackRate.value = Math.pow(2, (n.pitch - buffers[idx].root) / 12)
    const level = bank.gain * Math.min(1, Math.max(0.12, n.velocity / 115)) * (n.backing ? BACKING_GAIN : 1)
    gain.gain.setValueAtTime(level, start)
    gain.gain.setTargetAtTime(0, end, bank.release / 3)
    source.connect(gain)
    gain.connect(this.out)
    source.start(start)
    source.stop(end + bank.release)
    this.voices.push({ source, gain, end: end + bank.release, pitch: n.pitch, hit })
  }

  private tick(): void {
    const o = this.opts
    if (!o) return
    const now = this.ctx.currentTime
    this.voices = dropEnded(this.voices, now)
    this.clicks = dropEnded(this.clicks, now)
    let horizon = this.songTime() + LOOKAHEAD * o.rate
    this.schedule(o, Math.min(horizon, o.to))
    while (o.loop && o.gapless && horizon >= o.to && o.to > o.loopStart) {
      this.startCtx = this.at(o.to)
      this.startSong = o.loopStart
      this.nextNote = firstAt(this.notes, o.loopStart)
      this.nextBeat = firstAt(this.beats.map(t => ({ t })), o.loopStart)
      this.scheduledTo = o.loopStart
      horizon = this.songTime() + LOOKAHEAD * o.rate
      this.schedule(o, Math.min(horizon, o.to))
    }
    if (!o.gapless && this.songTime() >= o.to) {
      if (o.loop && o.onLoop) o.onLoop()
      else if (o.loop) void this.play({ ...o, from: o.loopStart })
      else { this.stop(); this.startSong = o.to }
    }
  }

  private schedule(o: PlayOptions, until: number): void {
    this.scheduledTo = Math.max(this.scheduledTo, until)
    while (this.nextNote < this.notes.length && this.notes[this.nextNote].t < until) {
      const n = this.notes[this.nextNote++]
      if (n.backing || !o.muted.includes(n.part)) this.voice(n)
    }
    while (o.metronome && this.click && this.nextBeat < this.beats.length && this.beats[this.nextBeat] < until) {
      this.clickAt(this.at(this.beats[this.nextBeat++]), 0.6)
    }
  }

  private clickAt(when: number, volume: number): void {
    if (!this.click || tooLate(when, this.ctx.currentTime)) return
    const source = this.ctx.createBufferSource()
    const gain = this.ctx.createGain()
    source.buffer = this.click
    gain.gain.value = volume
    source.connect(gain)
    gain.connect(this.out)
    const start = Math.max(when, this.ctx.currentTime)
    source.start(start)
    this.clicks.push({ gain, end: start + this.click.duration })
  }
}
