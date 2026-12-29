import { AudioContext } from 'react-native-audio-api'
import { Band } from '../backing/band'
import type { BackingTrack, Mix } from '../backing/model'
import { closeGate, dropEnded, openGate, outputBus, setBusVolume, tooLate, type Sounding } from './audioOut'
import { firstAt, type Hit } from './practice'
import { KitSampler } from './kit'
import { countInTimes, type CountIn } from './countin'

const CLICK_SAMPLE = require('../../assets/drums/76.wav')
const CLICK = 76
const LOOKAHEAD = 0.2
const TICK_MS = 40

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

/** Lecteur de batterie : chaque coup est programmé sur l'horloge audio un peu en avance (pas de dérive avec le BPM). */
export class DrumPlayer {
  private ctx = new AudioContext()
  private bus = outputBus(this.ctx)
  private out = openGate(this.ctx, this.bus)
  private sampler: KitSampler
  private band: Band
  private voices: Sounding[] = []
  private timer: ReturnType<typeof setInterval> | null = null
  private opts: PlayOptions | null = null
  private startCtx = 0
  private startSong = 0
  private nextHit = 0
  private nextBeat = 0
  private scheduledTo = 0
  private audible = true

  constructor(private hits: Hit[], private beats: number[], kit = 'standard', backing: BackingTrack[] = []) {
    this.sampler = new KitSampler(this.ctx, kit)
    this.band = new Band(this.ctx, backing)
    this.band.open(this.out)
  }

  async load(): Promise<void> {
    await Promise.all([this.sampler.load(), this.sampler.add(CLICK, CLICK_SAMPLE), this.band.load()])
  }

  /** Autre kit ; les coups suivants le prennent. */
  setKit(kit: string): Promise<void> {
    return this.sampler.setKit(kit)
  }

  setMix(mix: Mix): void {
    this.band.setMix(mix)
  }

  setVolume(volume: number): void {
    this.audible = volume > 0
    setBusVolume(this.bus, volume)
  }

  get playing(): boolean {
    return this.timer !== null
  }

  /** Position dans le morceau (secondes du morceau, pas du monde réel). */
  songTime(): number {
    if (!this.opts || !this.timer) return this.startSong
    return this.startSong + (this.ctx.currentTime - this.startCtx) * this.opts.rate
  }

  /** Correspondance horloge murale -> morceau, pour l'affichage sur le fil de l'interface. */
  clock(): { wallMs: number; song: number; rate: number } {
    return { wallMs: Date.now(), song: this.songTime(), rate: this.opts && this.timer ? this.opts.rate : 0 }
  }

  async play(opts: PlayOptions): Promise<void> {
    this.stop()
    await this.ctx.resume()
    this.opts = { ...opts, countIn: undefined }
    this.startSong = opts.from
    const lead = countInTimes(opts.countIn, this.ctx.currentTime + 0.08, opts.rate)
    if (!opts.quiet) for (const when of lead.clicks) this.sound(CLICK, when, 90)
    this.startCtx = this.ctx.currentTime + 0.08 + lead.lead
    this.nextHit = firstAt(this.hits, opts.from)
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
    this.band.silence(this.ctx.currentTime)
  }

  seek(song: number): void {
    const wasPlaying = this.playing
    const opts = this.opts
    this.stop()
    this.startSong = song
    if (wasPlaying && opts) void this.play({ ...opts, from: song })
  }

  /** Nouveaux coups pendant la lecture (éditeur) : ce qui est déjà programmé reste, la suite suit la nouvelle grille. */
  update(hits: Hit[], beats: number[], to?: number): void {
    this.hits = hits
    this.beats = beats
    if (this.opts && to !== undefined) this.opts = { ...this.opts, to }
    this.nextHit = firstAt(hits, this.scheduledTo)
    this.nextBeat = firstAt(beats.map(t => ({ t })), this.scheduledTo)
  }

  /** Un coup tout de suite (essai d'un son, toucher du jeu). `song` : le coup attend cette heure du morceau. */
  async hit(pitch: number, velocity: number, song?: number): Promise<void> {
    if (this.ctx.state !== 'running') await this.ctx.resume()
    this.sound(pitch, this.hitAt(song), velocity)
  }

  /** Coupe tout ce qui sonne ou est déjà programmé, lecture comprise (relance d'une partie). */
  cut(): void {
    this.stop()
    closeGate(this.ctx, this.out)
    this.out = openGate(this.ctx, this.bus)
    this.band.open(this.out)
    this.voices = []
  }

  release(): void {
    this.stop()
    void this.ctx.close()
  }

  private at(song: number): number {
    return this.startCtx + (song - this.startSong) / (this.opts?.rate ?? 1)
  }

  /** Instant audio d'un toucher : à l'heure `song` de sa note s'il la devance, sinon tout de suite. */
  private hitAt(song?: number): number {
    const now = this.ctx.currentTime
    return song === undefined || !this.timer ? now : Math.max(now, this.at(song))
  }

  private sound(pitch: number, when: number, velocity: number): void {
    const now = this.ctx.currentTime
    if (tooLate(when, now)) return
    this.voices = dropEnded(this.voices, now)
    const v = this.sampler.voice(this.out, pitch, velocity, Math.max(when, now))
    if (v) this.voices.push(v)
  }

  private tick(): void {
    const o = this.opts
    if (!o) return
    let horizon = this.songTime() + LOOKAHEAD * o.rate
    this.schedule(o, Math.min(horizon, o.to))
    while (o.loop && o.gapless && horizon >= o.to && o.to > o.loopStart) {
      this.startCtx = this.at(o.to)
      this.startSong = o.loopStart
      this.nextHit = firstAt(this.hits, o.loopStart)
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
    while (this.nextHit < this.hits.length && this.hits[this.nextHit].t < until) {
      const h = this.hits[this.nextHit++]
      if (this.audible && !o.muted.includes(h.limb)) this.sound(h.pitch, this.at(h.t), h.velocity)
    }
    this.band.schedule(until, song => this.at(song))
    while (o.metronome && this.nextBeat < this.beats.length && this.beats[this.nextBeat] < until) {
      this.sound(CLICK, this.at(this.beats[this.nextBeat++]), 70)
    }
  }
}
