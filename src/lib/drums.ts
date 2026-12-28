import { AudioContext, type AudioBuffer } from 'react-native-audio-api'
import { closeGate, dropEnded, openGate, outputBus, tooLate, type Sounding } from './audioOut'
import { firstAt, type Hit } from './practice'
import { countInTimes, type CountIn } from './countin'

/** Kits par son (src/sounds/registry.ts) : le kit standard en WAV, les autres rendus par tools/sounds/render.py. */
const KITS: Record<string, Record<number, number>> = {
  standard: {
    36: require('../../assets/drums/36.wav'),
    37: require('../../assets/drums/37.wav'),
    38: require('../../assets/drums/38.wav'),
    42: require('../../assets/drums/42.wav'),
    43: require('../../assets/drums/43.wav'),
    44: require('../../assets/drums/44.wav'),
    46: require('../../assets/drums/46.wav'),
    47: require('../../assets/drums/47.wav'),
    48: require('../../assets/drums/48.wav'),
    49: require('../../assets/drums/49.wav'),
    51: require('../../assets/drums/51.wav'),
  },
  power: {
    36: require('../../assets/sounds/drums-power/36.mp3'),
    37: require('../../assets/sounds/drums-power/37.mp3'),
    38: require('../../assets/sounds/drums-power/38.mp3'),
    42: require('../../assets/sounds/drums-power/42.mp3'),
    43: require('../../assets/sounds/drums-power/43.mp3'),
    44: require('../../assets/sounds/drums-power/44.mp3'),
    46: require('../../assets/sounds/drums-power/46.mp3'),
    47: require('../../assets/sounds/drums-power/47.mp3'),
    48: require('../../assets/sounds/drums-power/48.mp3'),
    49: require('../../assets/sounds/drums-power/49.mp3'),
    51: require('../../assets/sounds/drums-power/51.mp3'),
  },
  brush: {
    36: require('../../assets/sounds/drums-brush/36.mp3'),
    37: require('../../assets/sounds/drums-brush/37.mp3'),
    38: require('../../assets/sounds/drums-brush/38.mp3'),
    42: require('../../assets/sounds/drums-brush/42.mp3'),
    43: require('../../assets/sounds/drums-brush/43.mp3'),
    44: require('../../assets/sounds/drums-brush/44.mp3'),
    46: require('../../assets/sounds/drums-brush/46.mp3'),
    47: require('../../assets/sounds/drums-brush/47.mp3'),
    48: require('../../assets/sounds/drums-brush/48.mp3'),
    49: require('../../assets/sounds/drums-brush/49.mp3'),
    51: require('../../assets/sounds/drums-brush/51.mp3'),
  },
}
const CLICK_SAMPLE = require('../../assets/drums/76.wav')
const FALLBACK: Record<number, number> = { 35: 36, 40: 38, 41: 43, 45: 47, 50: 48, 57: 49, 59: 51 }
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
  private buffers = new Map<number, AudioBuffer>()
  private voices: Sounding[] = []
  private timer: ReturnType<typeof setInterval> | null = null
  private opts: PlayOptions | null = null
  private startCtx = 0
  private startSong = 0
  private nextHit = 0
  private nextBeat = 0
  private scheduledTo = 0

  constructor(private hits: Hit[], private beats: number[], private kit = 'standard') {}

  async load(): Promise<void> {
    const [click] = await Promise.all([this.ctx.decodeAudioData(CLICK_SAMPLE), this.setKit(this.kit, true)])
    this.buffers.set(CLICK, click)
  }

  /** Autre kit ; les coups suivants le prennent. */
  async setKit(kit: string, force = false): Promise<void> {
    if (kit === this.kit && !force) return
    const samples = KITS[kit] ?? KITS.standard
    const decoded = await Promise.all(Object.entries(samples).map(async ([pitch, asset]) =>
      [Number(pitch), await this.ctx.decodeAudioData(asset)] as const))
    this.kit = kit
    for (const [pitch, buffer] of decoded) this.buffers.set(pitch, buffer)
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
    this.scheduledTo = opts.from
    this.timer = setInterval(() => this.tick(), TICK_MS)
    this.tick()
  }

  stop(): void {
    if (!this.timer) return
    this.startSong = this.songTime()
    clearInterval(this.timer)
    this.timer = null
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
    const buffer = this.buffers.get(pitch) ?? this.buffers.get(FALLBACK[pitch] ?? -1)
    const now = this.ctx.currentTime
    if (!buffer || tooLate(when, now)) return
    this.voices = dropEnded(this.voices, now)
    const source = this.ctx.createBufferSource()
    const gain = this.ctx.createGain()
    source.buffer = buffer
    gain.gain.value = Math.min(1, Math.max(0.15, velocity / 110))
    source.connect(gain)
    gain.connect(this.out)
    const start = Math.max(when, now)
    source.start(start)
    this.voices.push({ gain, end: start + buffer.duration })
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
      if (!o.muted.includes(h.limb)) this.sound(h.pitch, this.at(h.t), h.velocity)
    }
    while (o.metronome && this.nextBeat < this.beats.length && this.beats[this.nextBeat] < until) {
      this.sound(CLICK, this.at(this.beats[this.nextBeat++]), 70)
    }
  }
}
