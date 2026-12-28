/** Couleurs des notes : celles de l'app, et une version sûre pour les daltoniens (palette d'Okabe et Ito, éclaircie
 * pour le fond sombre), où deux couleurs voisines ne se confondent pour aucun des trois types de daltonisme. */
const SKY = '#56B4E9'
const ORANGE = '#E69F00'
const YELLOW = '#F0E442'
const PURPLE = '#CC79A7'
const GREEN = '#2BC4A0'
const VERMILLION = '#F07A3A'
const BLUE = '#4C9BE8'
const WHITE = '#F5F5F5'

export interface Palette {
  lanes: string[]
  /** Éléments de la batterie de gauche à droite, puis la grosse caisse. */
  drums: string[]
  limbs: { LH: string; RH: string; LF: string; RF: string }
  hands: string[]
  guitar: string[]
  violin: string[]
}

export const STANDARD: Palette = {
  lanes: ['#7DD3FC', '#A78BFA', '#F472B6', '#FBBF24'],
  drums: ['#FFC928', '#FF7A2B', '#1FD8C0', '#4F9BFF', '#A06BFF', '#FF4FB4', '#FFE9A0', '#FF3B3B'],
  limbs: { LH: '#22D3EE', RH: '#FBBF24', LF: '#A78BFA', RF: '#FB7185' },
  hands: ['#22D3EE', '#FBBF24', '#A78BFA', '#FB7185', '#34D399', '#F472B6', '#60A5FA', '#FDBA74'],
  guitar: ['#F472B6', '#A78BFA', '#38BDF8', '#34D399', '#FBBF24', '#FB923C'],
  violin: ['#F472B6', '#38BDF8', '#34D399', '#FB923C'],
}

export const COLOR_SAFE: Palette = {
  lanes: [SKY, ORANGE, YELLOW, PURPLE],
  drums: [YELLOW, VERMILLION, GREEN, PURPLE, SKY, ORANGE, WHITE, BLUE],
  limbs: { LH: SKY, RH: ORANGE, LF: PURPLE, RF: YELLOW },
  hands: [SKY, ORANGE, PURPLE, YELLOW, GREEN, VERMILLION, BLUE, WHITE],
  guitar: [PURPLE, ORANGE, SKY, GREEN, YELLOW, VERMILLION],
  violin: [PURPLE, SKY, GREEN, ORANGE],
}
