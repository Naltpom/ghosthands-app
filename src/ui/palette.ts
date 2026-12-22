import { GUITAR_COLORS } from '../instruments/guitar/model'
import { HAND_COLORS } from '../instruments/piano/model'
import { VIOLIN_COLORS } from '../instruments/violin/model'
import { COLOR_SAFE, STANDARD, type Palette } from '../lib/palettes'
import { LIMB_COLORS } from '../lib/practice'
import { onPrefs, usePrefs } from '../lib/usePrefs'

const paletteFor = (colorBlind: boolean): Palette => (colorBlind ? COLOR_SAFE : STANDARD)

/** Couleurs des notes selon la préférence. Les dessins du fil de l'interface les reçoivent d'ici : ils gardent la
 * première copie d'un tableau et ne voient jamais une modification sur place. */
export const usePalette = (): Palette => paletteFor(usePrefs().colorBlind)

/** Tables lues par le code de l'écran (légendes, vignettes), mises à jour avant le rendu qui suit le réglage. */
onPrefs(({ colorBlind }) => {
  const p = paletteFor(colorBlind)
  HAND_COLORS.splice(0, HAND_COLORS.length, ...p.hands)
  GUITAR_COLORS.splice(0, GUITAR_COLORS.length, ...p.guitar)
  VIOLIN_COLORS.splice(0, VIOLIN_COLORS.length, ...p.violin)
  Object.assign(LIMB_COLORS, p.limbs)
})
