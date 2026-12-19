/** Détection de hauteur (YIN, de Cheveigné et Kawahara 2002) et d'attaque sur un bloc d'échantillons du micro. */

const THRESHOLD = 0.15
const MIN_HZ = 60
const MAX_HZ = 2000
export const SILENCE_RMS = 0.01

export function rms(samples: Float32Array): number {
  let sum = 0
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i]
  return Math.sqrt(sum / Math.max(1, samples.length))
}

/** Fréquence fondamentale en Hz, ou null pour un silence ou un son sans hauteur nette (batterie, bruit). */
export function detectPitch(samples: Float32Array, sampleRate: number): number | null {
  if (rms(samples) < SILENCE_RMS) return null
  const maxTau = Math.min(Math.floor(sampleRate / MIN_HZ), Math.floor(samples.length / 2))
  const minTau = Math.max(2, Math.floor(sampleRate / MAX_HZ))
  const d = new Float32Array(maxTau + 1)
  for (let tau = 1; tau <= maxTau; tau++) {
    let sum = 0
    for (let i = 0; i < maxTau; i++) {
      const diff = samples[i] - samples[i + tau]
      sum += diff * diff
    }
    d[tau] = sum
  }
  let running = 0
  for (let tau = 1; tau <= maxTau; tau++) {
    running += d[tau]
    d[tau] = running ? (d[tau] * tau) / running : 1
  }
  for (let tau = minTau; tau < maxTau; tau++) {
    if (d[tau] < THRESHOLD) {
      while (tau + 1 < maxTau && d[tau + 1] < d[tau]) tau++
      const a = d[tau - 1], b = d[tau], c = d[tau + 1]
      const shift = (a + c - 2 * b) ? (a - c) / (2 * (a + c - 2 * b)) : 0
      return sampleRate / (tau + shift)
    }
  }
  return null
}

export const midiOf = (hz: number) => Math.round(69 + 12 * Math.log2(hz / 440))

/** Attaque : l'énergie du bloc dépasse nettement celle des blocs précédents (coup de batterie, corde pincée). */
export class OnsetDetector {
  private level = 0
  private quietFor = Infinity

  private readonly ratio: number
  private readonly holdBlocks: number

  constructor(ratio = 2.2, holdBlocks = 3) { this.ratio = ratio; this.holdBlocks = holdBlocks }

  push(blockRms: number): boolean {
    const hit = blockRms > SILENCE_RMS * 2 && blockRms > this.level * this.ratio && this.quietFor >= this.holdBlocks
    this.quietFor = hit ? 0 : this.quietFor + 1
    this.level = this.level * 0.6 + blockRms * 0.4
    return hit
  }
}
