import type { InstrumentKey } from '../instruments/index.ts'

/** Sons proposés par instrument, le premier par défaut ; mêmes identifiants que l'API (`sound` d'une composition). */
export const SOUNDS: Record<InstrumentKey, readonly string[]> = {
  batterie: ['standard', 'power', 'brush'],
  piano: ['grand', 'electric', 'harpsichord'],
  guitare: ['nylon', 'steel', 'electric'],
  violon: ['violin', 'pizzicato', 'strings'],
}

/** Son à jouer : celui demandé s'il existe pour l'instrument, sinon le son par défaut. */
export function soundOf(instrument: InstrumentKey, sound?: string | null): string {
  const list = SOUNDS[instrument]
  return sound && list.includes(sound) ? sound : list[0]
}

/** Valeur envoyée à l'API : `null` pour le son par défaut. */
export function storedSound(instrument: InstrumentKey, sound?: string | null): string | null {
  const s = soundOf(instrument, sound)
  return s === SOUNDS[instrument][0] ? null : s
}
