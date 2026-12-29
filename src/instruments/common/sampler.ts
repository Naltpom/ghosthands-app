import type { AudioBuffer, AudioBufferSourceNode, AudioContext, GainNode } from 'react-native-audio-api'
import type { Sounding } from '../../lib/audioOut'

/** Banque d'échantillons : une note toutes les `step` demi-tons à partir de `low`, transposée à la lecture. */
export interface SampleBank { low: number; step: number; files: number[]; release: number; gain: number }

/** `struck` : lancée par un toucher, la même note refrappée l'efface. */
export interface Voice extends Sounding { source: AudioBufferSourceNode; pitch: number; fading?: boolean; struck?: boolean }

/** Ce qui fait sonner une note ; `null` si le son n'est pas (encore) chargé ou n'existe pas. */
export interface Sampler {
  load(): Promise<void>
  voice(out: GainNode, pitch: number, velocity: number, start: number, end: number): Voice | null
}

/** Éteint une voix en douceur ; elle reste suivie jusqu'à sa fin, pour être débranchée. */
export function fade(v: Voice, now: number, tau: number, length: number): void {
  v.gain.gain.cancelScheduledValues(now)
  v.gain.gain.setTargetAtTime(0, now, tau)
  v.source.stop(now + length)
  v.end = now + length
  v.fading = true
}

/** Échantillon d'une case de la banque et la note où il sonne juste. */
interface Sample { buffer: AudioBuffer; root: number }

/** Instrument à hauteur. */
export class PitchSampler implements Sampler {
  private samples: Sample[] = []

  /** `pitches` : les seules notes à jouer, quand on les connaît ; les autres sons de la banque ne sont pas décodés. */
  constructor(private ctx: AudioContext, private bank: SampleBank, private pitches?: number[]) {}

  /**
   * Décode la banque ; une case dont le fichier ne se décode pas prend l'échantillon voisin le plus proche, pour
   * qu'un seul son raté ne bloque pas tout le morceau.
   */
  async load(): Promise<void> {
    const { files, low, step } = this.bank
    const used = this.pitches && new Set(this.pitches.map(p => this.slot(p)))
    const decoded = await Promise.all(files.map((f, i) => (used && !used.has(i) ? null : this.ctx.decodeAudioData(f).catch(() => null))))
    const ok = decoded.flatMap((buffer, i) => (buffer ? [{ buffer, root: low + i * step }] : []))
    if (!ok.length) throw new Error('no sample decoded')
    this.samples = decoded.map((_, i) => {
      const pitch = low + i * step
      return ok.reduce((best, s) => (Math.abs(s.root - pitch) < Math.abs(best.root - pitch) ? s : best))
    })
  }

  private slot(pitch: number): number {
    const { files, low, step } = this.bank
    return Math.min(files.length - 1, Math.max(0, Math.round((pitch - low) / step)))
  }

  voice(out: GainNode, pitch: number, velocity: number, start: number, end: number): Voice | null {
    const { release } = this.bank
    const sample = this.samples[this.slot(pitch)]
    if (!sample) return null
    const source = this.ctx.createBufferSource()
    const gain = this.ctx.createGain()
    source.buffer = sample.buffer
    source.playbackRate.value = Math.pow(2, (pitch - sample.root) / 12)
    gain.gain.setValueAtTime(this.bank.gain * Math.min(1, Math.max(0.12, velocity / 115)), start)
    gain.gain.setTargetAtTime(0, end, release / 3)
    source.connect(gain)
    gain.connect(out)
    source.start(start)
    source.stop(end + release)
    return { source, gain, end: end + release, pitch }
  }
}
