import { AudioContext, type AudioBuffer } from 'react-native-audio-api'
import { Band } from '../../backing/band'
import type { BackingTrack, Mix } from '../../backing/model'
import { closeGate, dropEnded, openGate, outputBus, setBusVolume, tooLate, type Sounding } from '../../lib/audioOut'
import { countInTimes, type CountIn } from '../../lib/countin'
import { firstAt } from '../../lib/practice'
import type { Note } from './notes'
import { fade, PitchSampler, type SampleBank, type Voice } from './sampler'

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

/** L'accompagnement est joué par `Band`, à son propre volume. */
const mine = (notes: Note[]): Note[] => notes.filter(n => !n.backing)

/**
 * Lecteur d'un instrument à hauteur : chaque note est programmée sur l'horloge audio un peu en avance ; les notes
 * qui sonnent encore sont coupées en douceur à la pause.
 */
export class NotePlayer {
  private ctx = new AudioContext()
  private bus = outputBus(this.ctx)
  private out = openGate(this.ctx, this.bus)
  private sampler: PitchSampler
  private band: Band
  private notes: Note[]
  private click: AudioBuffer | null = null
  private voices: Voice[] = []
  /** Voix lancées par un toucher : la même note refrappée les efface. */
  private struck = new Set<Voice>()
  private clicks: Sounding[] = []
  private timer: ReturnType<typeof setInterval> | null = null
  private opts: PlayOptions | null = null
  private startCtx = 0
  private startSong = 0
  private nextNote = 0
  private nextBeat = 0
  private scheduledTo = 0

  constructor(notes: Note[], private beats: number[], private bank: SampleBank, backing: BackingTrack[] = [],
    private endOf: (n: Note) => number = n => n.t + n.d) {
    this.notes = mine(notes)
    this.sampler = new PitchSampler(this.ctx, bank)
    this.band = new Band(this.ctx, backing)
    this.band.open(this.out)
  }

  async load(): Promise<void> {
    void this.band.load()
    ;[, this.click] = await Promise.all([this.sampler.load(), this.ctx.decodeAudioData(CLICK).catch(() => null)])
  }

  /** Autre jeu d'échantillons ; les notes suivantes le prennent, celles qui sonnent finissent avec l'ancien. */
  async setBank(bank: SampleBank): Promise<void> {
    if (bank === this.bank) return
    const sampler = new PitchSampler(this.ctx, bank)
    await sampler.load()
    this.bank = bank
    this.sampler = sampler
  }

  setMix(mix: Mix): void {
    this.band.setMix(mix)
  }

  setVolume(volume: number): void {
    setBusVolume(this.bus, volume)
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
    this.band.from(opts.from)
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
    this.notes = mine(notes)
    this.beats = beats
    if (this.opts && to !== undefined) this.opts = { ...this.opts, to }
    this.nextNote = firstAt(this.notes, this.scheduledTo)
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
    for (const v of this.struck) {
      if (v.end <= start) this.struck.delete(v)
      else if (v.pitch === pitch) {
        fade(v, start, 0.02, 0.1)
        this.struck.delete(v)
      }
    }
    this.voices = dropEnded(this.voices, now)
    const v = this.sampler.voice(this.out, pitch, velocity, start, start + d)
    if (!v) return
    this.voices.push(v)
    this.struck.add(v)
  }

  /** Coupe tout ce qui sonne ou est déjà programmé, lecture comprise (relance d'une partie). */
  cut(): void {
    this.stop()
    closeGate(this.ctx, this.out)
    this.out = openGate(this.ctx, this.bus)
    this.band.open(this.out)
    this.voices = []
    this.struck.clear()
    this.clicks = []
  }

  release(): void {
    this.stop()
    void this.ctx.close()
  }

  private silence(): void {
    const now = this.ctx.currentTime
    for (const v of this.voices) fade(v, now, 0.03, 0.15)
    this.struck.clear()
    this.band.silence(now)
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
    const v = this.sampler.voice(this.out, n.pitch, n.velocity, start, Math.max(start + 0.05, this.at(this.endOf(n))))
    if (v) this.voices.push(v)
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
      this.band.from(o.loopStart)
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
      if (!o.muted.includes(n.part)) this.voice(n)
    }
    this.band.schedule(until, song => this.at(song))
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
