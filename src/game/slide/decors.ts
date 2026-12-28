import type { DataModule } from '@shopify/react-native-skia'
import { SHEETS } from './sheets'

/** Morceau d'une planche : x, y, largeur, hauteur, puis point d'ancrage (sol de l'objet, coin de la vue pour la luge, ou cible pour une main). */
export type Piece = readonly [number, number, number, number, number, number]
export type ObjectKey = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'gate'
/** Teintes des mains, palets et cibles, de gauche à droite. */
export type Hue = 'orange' | 'yellow' | 'violet' | 'teal'
export const HUES: Hue[] = ['orange', 'yellow', 'violet', 'teal']
export type RigKey = 'rig' | Hue

/** Ce qui flotte dans l'air : `fall` en m/s (négatif : monte), `sway` en m, `size` en m, `flat` : pétale ou confetti qui tourne. */
interface Weather { colors: string[]; count: number; size: number; fall: number; sway: number; flat?: boolean }

export type DecorKey = 'winter' | 'haunted' | 'candy' | 'canyon' | 'jungle' | 'reef' | 'neon' | 'volcano' | 'space' | 'lac' | 'sakura'

export interface Decor {
  key: DecorKey
  /** Brume de l'horizon : la même que le bas du fond peint. */
  fog: string
  /** Objets du bord de piste, tirés au hasard dans cette suite : une lettre répétée revient plus souvent. */
  scatter: string
  weather: Weather
  objects: DataModule
  rig: DataModule
  back: DataModule
  road: DataModule
  thumb: number
  pieces: Record<ObjectKey, Piece>
  hands: Record<RigKey, Piece>
}

export const COMMON = { image: require('../../../assets/slide/common.webp') as DataModule, ...SHEETS.common }

export const DECORS: Decor[] = [
  {
    key: 'winter', fog: '#A9A8E6', scatter: 'aaaabbcdeff', ...SHEETS.winter,
    weather: { colors: ['#FFFFFF', '#DCE4FF'], count: 60, size: 0.045, fall: 1.1, sway: 0.5 },
    objects: require('../../../assets/slide/winter-objects.webp'), rig: require('../../../assets/slide/winter-rig.webp'),
    back: require('../../../assets/slide/winter-back.webp'), road: require('../../../assets/slide/winter-road.webp'), thumb: require('../../../assets/slide/winter-thumb.webp'),
  },
  {
    key: 'haunted', fog: '#6A5596', scatter: 'aaabbcddeeff', ...SHEETS.haunted,
    weather: { colors: ['#8FF0C0', '#C77BFF'], count: 26, size: 0.05, fall: -0.35, sway: 0.9 },
    objects: require('../../../assets/slide/haunted-objects.webp'), rig: require('../../../assets/slide/haunted-rig.webp'),
    back: require('../../../assets/slide/haunted-back.webp'), road: require('../../../assets/slide/haunted-road.webp'), thumb: require('../../../assets/slide/haunted-thumb.webp'),
  },
  {
    key: 'candy', fog: '#FFD9EC', scatter: 'aabbcddeefff', ...SHEETS.candy,
    weather: { colors: ['#FF5C8A', '#4FD1E8', '#FFD23F', '#8BE36B'], count: 36, size: 0.06, fall: 0.9, sway: 0.6, flat: true },
    objects: require('../../../assets/slide/candy-objects.webp'), rig: require('../../../assets/slide/candy-rig.webp'),
    back: require('../../../assets/slide/candy-back.webp'), road: require('../../../assets/slide/candy-road.webp'), thumb: require('../../../assets/slide/candy-thumb.webp'),
  },
  {
    key: 'canyon', fog: '#F7B084', scatter: 'aaabbbcddef', ...SHEETS.canyon,
    weather: { colors: ['#FFE2B0', '#FFC98A'], count: 26, size: 0.03, fall: 0.12, sway: 1.2 },
    objects: require('../../../assets/slide/canyon-objects.webp'), rig: require('../../../assets/slide/canyon-rig.webp'),
    back: require('../../../assets/slide/canyon-back.webp'), road: require('../../../assets/slide/canyon-road.webp'), thumb: require('../../../assets/slide/canyon-thumb.webp'),
  },
  {
    key: 'jungle', fog: '#C2EBCB', scatter: 'aaabbbcdddeef', ...SHEETS.jungle,
    weather: { colors: ['#FFF6B0', '#D8FF9A'], count: 26, size: 0.035, fall: -0.15, sway: 1 },
    objects: require('../../../assets/slide/jungle-objects.webp'), rig: require('../../../assets/slide/jungle-rig.webp'),
    back: require('../../../assets/slide/jungle-back.webp'), road: require('../../../assets/slide/jungle-road.webp'), thumb: require('../../../assets/slide/jungle-thumb.webp'),
  },
  {
    key: 'reef', fog: '#2A83C0', scatter: 'aaabbbccddeef', ...SHEETS.reef,
    weather: { colors: ['#CFF6FF', '#9FE8FF'], count: 40, size: 0.055, fall: -1.4, sway: 0.35 },
    objects: require('../../../assets/slide/reef-objects.webp'), rig: require('../../../assets/slide/reef-rig.webp'),
    back: require('../../../assets/slide/reef-back.webp'), road: require('../../../assets/slide/reef-road.webp'), thumb: require('../../../assets/slide/reef-thumb.webp'),
  },
  {
    key: 'neon', fog: '#7A2A90', scatter: 'aaabbbcddeef', ...SHEETS.neon,
    weather: { colors: ['#25E6FF', '#FF2E9A', '#FFD23F'], count: 24, size: 0.035, fall: -0.5, sway: 0.4 },
    objects: require('../../../assets/slide/neon-objects.webp'), rig: require('../../../assets/slide/neon-rig.webp'),
    back: require('../../../assets/slide/neon-back.webp'), road: require('../../../assets/slide/neon-road.webp'), thumb: require('../../../assets/slide/neon-thumb.webp'),
  },
  {
    key: 'volcano', fog: '#8E3C2C', scatter: 'aaabbcdddeeff', ...SHEETS.volcano,
    weather: { colors: ['#FFB03A', '#FF6A1E', '#FFD890'], count: 48, size: 0.04, fall: -1.1, sway: 0.7 },
    objects: require('../../../assets/slide/volcano-objects.webp'), rig: require('../../../assets/slide/volcano-rig.webp'),
    back: require('../../../assets/slide/volcano-back.webp'), road: require('../../../assets/slide/volcano-road.webp'), thumb: require('../../../assets/slide/volcano-thumb.webp'),
  },
  {
    key: 'space', fog: '#33296E', scatter: 'aaabbbcddeef', ...SHEETS.space,
    weather: { colors: ['#FFFFFF', '#9FE8FF', '#C9B0FF'], count: 34, size: 0.03, fall: 0, sway: 0.1 },
    objects: require('../../../assets/slide/space-objects.webp'), rig: require('../../../assets/slide/space-rig.webp'),
    back: require('../../../assets/slide/space-back.webp'), road: require('../../../assets/slide/space-road.webp'), thumb: require('../../../assets/slide/space-thumb.webp'),
  },
  {
    key: 'lac', fog: '#7C74BE', scatter: 'aaabbccddeeff', ...SHEETS.lac,
    weather: { colors: ['#FFE08A', '#FFF3C4', '#FFC4E0'], count: 30, size: 0.035, fall: -0.2, sway: 0.9 },
    objects: require('../../../assets/slide/lac-objects.webp'), rig: require('../../../assets/slide/lac-rig.webp'),
    back: require('../../../assets/slide/lac-back.webp'), road: require('../../../assets/slide/lac-road.webp'), thumb: require('../../../assets/slide/lac-thumb.webp'),
  },
  {
    key: 'sakura', fog: '#FAD8E0', scatter: 'aaaabbcddeff', ...SHEETS.sakura,
    weather: { colors: ['#FFB3CF', '#FF8AB4', '#FFE0EC'], count: 50, size: 0.07, fall: 0.8, sway: 0.9, flat: true },
    objects: require('../../../assets/slide/sakura-objects.webp'), rig: require('../../../assets/slide/sakura-rig.webp'),
    back: require('../../../assets/slide/sakura-back.webp'), road: require('../../../assets/slide/sakura-road.webp'), thumb: require('../../../assets/slide/sakura-thumb.webp'),
  },
]

/** Décor de la vidéo parcours d'un morceau, donné par l'API ; un décor que cette version ne connaît pas est ignoré. */
export const rideDecor = (key?: string | null): Decor | undefined => DECORS.find(d => d.key === key)

/** Décor d'un morceau sans vidéo : tiré au sort par son identifiant, donc toujours le même. */
export const decorFor = (song: number): Decor => DECORS[(Math.imul(song, 2654435761) >>> 0) % DECORS.length]

export const randomDecor = (): Decor => DECORS[Math.floor(Math.random() * DECORS.length)]
