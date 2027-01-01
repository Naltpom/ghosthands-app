import type { DataModule, SkImage } from '@shopify/react-native-skia'
import { useMemo } from 'react'
import { useImages } from '../game/slide/useImages'
import type { Glyph } from './show'

const SHEETS: DataModule[] = [
  require('../../assets/joined/digits/0.webp'), require('../../assets/joined/digits/1.webp'), require('../../assets/joined/digits/2.webp'),
  require('../../assets/joined/digits/3.webp'), require('../../assets/joined/digits/4.webp'), require('../../assets/joined/digits/5.webp'),
  require('../../assets/joined/digits/6.webp'), require('../../assets/joined/digits/7.webp'), require('../../assets/joined/digits/8.webp'),
  require('../../assets/joined/digits/9.webp'),
]
const same = (images: SkImage[]) => images

/** Planche de chaque chiffre du numéro, lue une seule fois quand il se répète ; null avant leur arrivée. */
export function useDigits(glyphs: Glyph[]): SkImage[] | null {
  const digits = useMemo(() => [...new Set(glyphs.map(g => g.digit))], [glyphs])
  const images = useImages(useMemo(() => digits.map(d => SHEETS[d]), [digits]), same)
  return useMemo(() => images && glyphs.map(g => images[digits.indexOf(g.digit)]), [images, glyphs, digits])
}
