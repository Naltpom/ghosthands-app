import type { AudioBuffer, AudioContext, GainNode } from 'react-native-audio-api'
import type { Sampler, Voice } from '../instruments/common/sampler'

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
/** Élément le plus proche dans le kit ; les percussions (mains, tambourin, grelots, congas) ne servent qu'à l'accompagnement. */
const FALLBACK: Record<number, number> = {
  35: 36, 40: 38, 41: 43, 45: 47, 50: 48, 57: 49, 59: 51,
  39: 38, 52: 49, 53: 51, 54: 42, 55: 49, 60: 48, 61: 47, 62: 48, 63: 48, 64: 47, 69: 42, 70: 42, 82: 42, 83: 42,
}

/** Batterie : un échantillon par élément, joué en entier. */
export class KitSampler implements Sampler {
  private buffers = new Map<number, AudioBuffer>()
  private loaded: string | null = null

  constructor(private ctx: AudioContext, private kit: string) {}

  load(): Promise<void> {
    return this.setKit(this.kit)
  }

  async setKit(kit: string): Promise<void> {
    if (kit === this.loaded) return
    const samples = KITS[kit] ?? KITS.standard
    await Promise.all(Object.entries(samples).map(([pitch, asset]) => this.add(Number(pitch), asset)))
    this.loaded = kit
  }

  async add(pitch: number, asset: number): Promise<void> {
    this.buffers.set(pitch, await this.ctx.decodeAudioData(asset))
  }

  voice(out: GainNode, pitch: number, velocity: number, start: number): Voice | null {
    const buffer = this.buffers.get(pitch) ?? this.buffers.get(FALLBACK[pitch] ?? -1)
    if (!buffer) return null
    const source = this.ctx.createBufferSource()
    const gain = this.ctx.createGain()
    source.buffer = buffer
    gain.gain.value = Math.min(1, Math.max(0.15, velocity / 110))
    source.connect(gain)
    gain.connect(out)
    source.start(start)
    return { source, gain, end: start + buffer.duration, pitch }
  }
}
