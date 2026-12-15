import type { SampleBank } from '../common/player'

/** Échantillons FluidR3_GM (licence MIT), rendus par tools/sounds/render.py. */
export const GUITAR_BANK: SampleBank = {
  low: 40,
  step: 3,
  release: 0.25,
  gain: 1.0,
  files: [
    require('../../../assets/sounds/guitar/40.mp3'),
    require('../../../assets/sounds/guitar/43.mp3'),
    require('../../../assets/sounds/guitar/46.mp3'),
    require('../../../assets/sounds/guitar/49.mp3'),
    require('../../../assets/sounds/guitar/52.mp3'),
    require('../../../assets/sounds/guitar/55.mp3'),
    require('../../../assets/sounds/guitar/58.mp3'),
    require('../../../assets/sounds/guitar/61.mp3'),
    require('../../../assets/sounds/guitar/64.mp3'),
    require('../../../assets/sounds/guitar/67.mp3'),
    require('../../../assets/sounds/guitar/70.mp3'),
    require('../../../assets/sounds/guitar/73.mp3'),
    require('../../../assets/sounds/guitar/76.mp3'),
    require('../../../assets/sounds/guitar/79.mp3'),
    require('../../../assets/sounds/guitar/82.mp3'),
    require('../../../assets/sounds/guitar/85.mp3'),
    require('../../../assets/sounds/guitar/88.mp3'),
  ],
}
