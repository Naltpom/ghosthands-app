import { LANE_COLORS } from '../game/draw'
import { GUITAR_COLORS } from '../instruments/guitar/model'
import { HAND_COLORS } from '../instruments/piano/model'
import { VIOLIN_COLORS } from '../instruments/violin/model'
import { COLOR_SAFE, STANDARD } from '../lib/palettes'
import { LIMB_COLORS } from '../lib/practice'

/** Les tableaux de couleurs sont modifiés sur place : les dessins les lisent à chaque image, sans rien à propager. */
export function applyPalette(colorBlind: boolean): void {
  const p = colorBlind ? COLOR_SAFE : STANDARD
  LANE_COLORS.splice(0, LANE_COLORS.length, ...p.lanes)
  HAND_COLORS.splice(0, HAND_COLORS.length, ...p.hands)
  GUITAR_COLORS.splice(0, GUITAR_COLORS.length, ...p.guitar)
  VIOLIN_COLORS.splice(0, VIOLIN_COLORS.length, ...p.violin)
  Object.assign(LIMB_COLORS, p.limbs)
}
