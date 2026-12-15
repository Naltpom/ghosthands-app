/** Batterie 3D (rendue avec three.js) en calques : un par élément frappé, plus le sol et les pieds. Positions en pixels de l'image 1586×1263. */
export type KitKind = 'static' | 'cymbal' | 'drum' | 'pedal'

export interface KitLayer { name: string; image: number; lane: number; kind: KitKind; x: number; y: number; w: number; h: number; px: number; py: number }

export const KIT_W = 1586
export const KIT_H = 1263

/** Du fond vers l'avant. `lane` : couloir de LANES ; `px`, `py` : point d'appui de l'animation (haut du pied d'une cymbale, centre d'un fût). */
export const KIT_LAYERS: KitLayer[] = [
  { name: 'ground', image: require('../../assets/kit/ground.webp'), lane: -1, kind: 'static', x: 265, y: 586, w: 1289, h: 561, px: 701, py: 1126 },
  { name: 'hardware', image: require('../../assets/kit/hardware.webp'), lane: -1, kind: 'static', x: 116, y: 143, w: 1229, h: 1040, px: 763, py: 609 },
  { name: 'crash', image: require('../../assets/kit/crash.webp'), lane: 2, kind: 'cymbal', x: 188, y: 30, w: 311, h: 215, px: 342, py: 133 },
  { name: 'ride', image: require('../../assets/kit/ride.webp'), lane: 7, kind: 'cymbal', x: 1094, y: 135, w: 368, h: 273, px: 1279, py: 264 },
  { name: 'kick', image: require('../../assets/kit/kick.webp'), lane: 8, kind: 'drum', x: 518, y: 485, w: 385, h: 449, px: 709, py: 709 },
  { name: 'tom1', image: require('../../assets/kit/tom1.webp'), lane: 4, kind: 'drum', x: 466, y: 360, w: 241, h: 260, px: 590, py: 491 },
  { name: 'tom2', image: require('../../assets/kit/tom2.webp'), lane: 5, kind: 'drum', x: 731, y: 326, w: 267, h: 285, px: 861, py: 470 },
  { name: 'hihat', image: require('../../assets/kit/hihat.webp'), lane: 1, kind: 'cymbal', x: 35, y: 468, w: 291, h: 178, px: 185, py: 564 },
  { name: 'floor', image: require('../../assets/kit/floor.webp'), lane: 6, kind: 'drum', x: 887, y: 598, w: 365, h: 422, px: 1062, py: 807 },
  { name: 'snare', image: require('../../assets/kit/snare.webp'), lane: 3, kind: 'drum', x: 290, y: 630, w: 305, h: 293, px: 445, py: 773 },
  { name: 'pedal', image: require('../../assets/kit/pedal.webp'), lane: 0, kind: 'pedal', x: 30, y: 1107, w: 113, h: 125, px: 88, py: 1167 },
]
