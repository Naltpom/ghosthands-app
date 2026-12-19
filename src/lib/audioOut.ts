import type { AudioContext, GainNode } from 'react-native-audio-api'

const DRIVE = 2.2
const HEADROOM = 0.5

/** Courbe de saturation douce : les accords nombreux s'arrondissent au lieu d'écrêter (le grésillement). */
export function softClipCurve(size = 1025): Float32Array {
  const curve = new Float32Array(size)
  for (let i = 0; i < size; i++) {
    const x = (i / (size - 1)) * 2 - 1
    curve[i] = Math.tanh(DRIVE * x) / Math.tanh(DRIVE)
  }
  return curve
}

/** Entrée commune des voix d'un lecteur, branchée sur la sortie à travers la saturation douce. */
export function outputBus(ctx: AudioContext): GainNode {
  const bus = ctx.createGain()
  bus.gain.value = HEADROOM
  const shaper = ctx.createWaveShaper()
  shaper.curve = softClipCurve()
  bus.connect(shaper)
  shaper.connect(ctx.destination)
  return bus
}

/** Porte devant le bus : tout ce qui y passe (notes qui sonnent, coups déjà programmés) se coupe d'un seul geste. */
export function openGate(ctx: AudioContext, bus: GainNode): GainNode {
  const gate = ctx.createGain()
  gate.connect(bus)
  return gate
}

export function closeGate(ctx: AudioContext, gate: GainNode): void {
  gate.gain.cancelScheduledValues(ctx.currentTime)
  gate.gain.setTargetAtTime(0, ctx.currentTime, 0.015)
  setTimeout(() => gate.disconnect(), 200)
}

/** Une note programmée trop tard (fil JS bloqué, app en arrière-plan) est sautée plutôt que jouée en paquet. */
export const LATE = 0.06

export function tooLate(start: number, now: number): boolean {
  return start < now - LATE
}
