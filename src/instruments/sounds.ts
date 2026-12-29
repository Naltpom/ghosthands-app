import type { SampleBank } from './common/sampler'
import { GUITAR_SOUNDS } from './guitar/sounds'
import type { PitchedKey } from './index'
import { PIANO_SOUNDS } from './piano/sounds'
import { VIOLIN_SOUNDS } from './violin/sounds'

/** Sons de chaque instrument à hauteur, par nom (`src/sounds/registry.ts`). */
export const SOUNDS: Record<PitchedKey, Record<string, SampleBank>> = { piano: PIANO_SOUNDS, guitare: GUITAR_SOUNDS, violon: VIOLIN_SOUNDS }
