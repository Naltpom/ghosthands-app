import type { DataModule } from '@shopify/react-native-skia'
import type { DecorKey } from '../game/slide/decors'
import type { InstrumentKey } from '../instruments'

export const INSTRUMENT_SHEETS: Record<InstrumentKey, DataModule> = {
  batterie: require('../../assets/ride/batterie.webp'), piano: require('../../assets/ride/piano.webp'),
  guitare: require('../../assets/ride/guitare.webp'), violon: require('../../assets/ride/violon.webp'),
}

/** Piste de chaque décor, aux couleurs de sa vidéo : sol, bord, bois du chariot. */
export const ROADS: Record<DecorKey, { ground: string; edge: string; wood: string }> = {
  winter: { ground: '#26315C', edge: '#E8F2FF', wood: '#A5704A' },
  haunted: { ground: '#1F1836', edge: '#B9FFB0', wood: '#5A4280' },
  candy: { ground: '#40203A', edge: '#FFE2C4', wood: '#F07CA4' },
  canyon: { ground: '#2C2148', edge: '#F3C08A', wood: '#A85C42' },
  jungle: { ground: '#2C2624', edge: '#FFD27A', wood: '#86703F' },
  reef: { ground: '#0F2C4A', edge: '#FFD88A', wood: '#A56C3E' },
  neon: { ground: '#150F38', edge: '#38F0FF', wood: '#4B379A' },
  volcano: { ground: '#1D1420', edge: '#FF8A2A', wood: '#664A50' },
  space: { ground: '#141838', edge: '#8FE9FF', wood: '#B4BCD2' },
  lac: { ground: '#1A2050', edge: '#E9D9FF', wood: '#EAE4F6' },
  sakura: { ground: '#3A2440', edge: '#FFE0EC', wood: '#C98468' },
}

/** Couleur de chaque élément de la batterie, celle des vidéos ; la dernière est la grosse caisse. */
export const DRUM_COLORS = ['#FFC928', '#FF7A2B', '#1FD8C0', '#4F9BFF', '#A06BFF', '#FF4FB4', '#FFE9A0', '#FF3B3B']
