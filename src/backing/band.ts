import type { AudioContext, GainNode } from 'react-native-audio-api'
import { fade, PitchSampler, type Sampler, type Voice } from '../instruments/common/sampler'
import { dropEnded, tooLate } from '../lib/audioOut'
import { KitSampler } from '../lib/kit'
import { firstAt } from '../lib/practice'
import { DEFAULT_BACKING, volumeOf, type BackingTrack, type Mix } from './model'
import { backingBank } from './sounds'

/** Au-delà, la voix la plus ancienne s'éteint : un orchestre entier saturerait le fil audio d'un petit téléphone. */
const MAX_VOICES = 24

interface Part { track: BackingTrack; sampler: Sampler; gain: GainNode | null; next: number }

/**
 * Accompagnement d'un lecteur, dans son contexte audio et sur son horloge : il ne peut pas se décaler de l'instrument
 * de l'élève. Le lecteur dit quand programmer, reprendre et se taire ; un son pas encore chargé est sauté.
 */
export class Band {
  private parts: Part[]
  private voices: Voice[] = []
  private mix: Mix = { backing: DEFAULT_BACKING, mix: {} }

  constructor(private ctx: AudioContext, tracks: BackingTrack[]) {
    this.parts = tracks.map(track => ({
      track, gain: null, next: 0,
      sampler: track.key === 'batterie' ? new KitSampler(ctx, track.sound) : new PitchSampler(ctx, backingBank(track.key, track.sound)),
    }))
  }

  async load(): Promise<void> {
    await Promise.all(this.parts.map(p => p.sampler.load().catch(() => {})))
  }

  /** Branche les instruments sur la sortie du lecteur, au départ et chaque fois qu'il en ouvre une nouvelle. */
  open(out: GainNode): void {
    this.voices = []
    for (const p of this.parts) {
      p.gain = this.ctx.createGain()
      p.gain.gain.value = this.level(p)
      p.gain.connect(out)
    }
  }

  setMix(mix: Mix): void {
    this.mix = mix
    for (const p of this.parts) p.gain?.gain.setTargetAtTime(this.level(p), this.ctx.currentTime, 0.02)
  }

  from(song: number): void {
    for (const p of this.parts) p.next = firstAt(p.track.notes, song)
  }

  schedule(until: number, at: (song: number) => number): void {
    if (!this.parts.length) return
    const now = this.ctx.currentTime
    this.voices = dropEnded(this.voices, now)
    for (const p of this.parts) {
      const { notes } = p.track
      const heard = this.level(p) > 0
      while (p.next < notes.length && notes[p.next].t < until) {
        const n = notes[p.next++]
        const start = Math.max(at(n.t), now)
        if (!heard || !p.gain || tooLate(at(n.t), now)) continue
        const v = p.sampler.voice(p.gain, n.pitch, n.velocity, start, Math.max(start + 0.05, at(n.t + n.d)))
        if (v) this.voices.push(v)
      }
    }
    const live = this.voices.filter(v => !v.fading)
    for (const v of live.slice(0, Math.max(0, live.length - MAX_VOICES))) fade(v, now, 0.03, 0.15)
  }

  silence(now: number): void {
    for (const v of this.voices) fade(v, now, 0.03, 0.15)
  }

  private level(p: Part): number {
    return volumeOf(this.mix, p.track.key) / 100
  }
}
