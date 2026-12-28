import { BlendMode, FilterMode, MipmapMode, Skia, type SkCanvas, type SkColor, type SkColorFilter, type SkFont, type SkImage, type SkPaint, type SkPath } from '@shopify/react-native-skia'
import { bendAt, dropAt, FOCAL } from '../game/slide/track'
import { drawBurst, ink, WHITE, type WorldArt } from '../game/slide/world'
import type { Layer } from './sheets'
import type { RideTrack } from './model'
import { HIT_Z, RIDE_EYE, type Spot } from './view'

export interface RideArt { world: WorldArt; sheet: SkImage; ground: SkColor; edge: SkColor; wood: SkColorFilter }

/** Une image de la vue parcours. */
export interface RideScene extends RideTrack {
  now: number
  viewRate: number
  /** Parties que l'élève travaille ; les autres restent en transparence. */
  active: boolean[]
  /** Teintes de l'instrument : élément, main ou corde. */
  colors: SkColor[]
  /** Nom de chaque couloir, de gauche à droite ; à la batterie, la grosse caisse est la dernière. */
  names: string[]
  beats: number[]
  beatsPerBar: number
  camT: number[]
  camLo: number[]
  camHi: number[]
  width: number
  height: number
}

/** Ce que partagent les dessins d'une même image : toile, repères de l'écran, avancée, pinceaux. */
export interface Brush {
  canvas: SkCanvas
  art: RideArt
  cx: number
  horizon: number
  /** Mètres parcourus, et mètres par seconde de morceau. */
  s: number
  speed: number
  /** Secondes de morceau par seconde réelle : durée des éclats. */
  slow: number
  fill: SkPaint
  stroke: SkPaint
  img: SkPaint
  font: SkFont
}

export const RIM = ink('#EFE7DB')
export const NIGHT = ink('#1C0B26')
const SHADOW = ink('rgba(8,6,28,0.4)')
/** Notes visibles jusqu'à cette distance (m), et part d'opacité des parties que l'élève ne joue pas. */
export const NOTE_FAR = 78
export const FADED = 0.28

export const zOf = (b: Brush, t: number, now: number): number => {
  'worklet'
  return HIT_Z + (t - now) * b.speed
}
export const roadX = (b: Brush, x: number, z: number): number => {
  'worklet'
  return b.cx + ((x + bendAt(b.s, z)) * FOCAL) / z
}
export const roadY = (b: Brush, z: number, h = 0): number => {
  'worklet'
  return b.horizon + dropAt(z, h, RIDE_EYE)
}

/** Une note arrive de l'horizon en se découvrant. */
export const fadeIn = (z: number): number => {
  'worklet'
  return Math.min(1, (NOTE_FAR - z) / 14)
}

/** Calque de l'instrument, à sa place dans la vue, avec le pinceau des images ou celui donné. */
export function layer(b: Brush, l: Layer, paint?: SkPaint): void {
  'worklet'
  const { canvas, art, cx, horizon, img } = b
  const src = { x: l[0], y: l[1], width: l[2], height: l[3] }
  const dst = { x: cx - l[4] / l[6], y: horizon - l[5] / l[6], width: l[2] / l[6], height: l[3] / l[6] }
  canvas.drawImageRectOptions(art.sheet, src, dst, FilterMode.Linear, MipmapMode.None, paint ?? img)
}

/** Éclair de couleur sur un élément qui vient d'être frappé ; `f` : sa force. */
export function flash(b: Brush, l: Layer, f: number, color: SkColor): void {
  'worklet'
  if (f <= 0.02) return
  const paint = Skia.Paint()
  paint.setColorFilter(Skia.ColorFilter.MakeBlend(color, BlendMode.SrcIn))
  paint.setAlphaf(0.5 * f)
  layer(b, l, paint)
}

/** Calque rendu en gris, teinté de la couleur de sa note : il suit la palette de l'élève. */
export function tinted(b: Brush, l: Layer, color: SkColor): void {
  'worklet'
  b.img.setColorFilter(Skia.ColorFilter.MakeBlend(color, BlendMode.Modulate))
  layer(b, l)
  b.img.setColorFilter(null)
}

/** Quadrilatère dont les coins sont donnés à l'écran. */
export function quad(p: number[]): SkPath {
  'worklet'
  return Skia.PathBuilder.Make().moveTo(p[0], p[1]).lineTo(p[2], p[3]).lineTo(p[4], p[5]).lineTo(p[6], p[7]).close().build()
}

/** Bande en travers de la piste, entre deux distances. */
export function band(b: Brush, half: number, z0: number, z1: number, h: number, color: SkColor, alpha: number): void {
  'worklet'
  const [y0, y1] = [roadY(b, z0, h), roadY(b, z1, h)]
  b.fill.setColor(color)
  b.fill.setAlphaf(alpha)
  b.canvas.drawPath(quad([roadX(b, -half, z0), y0, roadX(b, half, z0), y0, roadX(b, half, z1), y1, roadX(b, -half, z1), y1]), b.fill)
  b.fill.setAlphaf(1)
}

export function shadowOval(b: Brush, x: number, y: number, rx: number, ry: number, alpha: number): void {
  'worklet'
  b.fill.setColor(SHADOW)
  b.fill.setAlphaf(alpha * 0.4)
  b.canvas.drawOval(Skia.XYWHRect(x - rx, y - ry, rx * 2, ry * 2), b.fill)
}

/** Texte centré, clair cerné de nuit comme dans les vidéos. */
export function label(b: Brush, text: string, x: number, y: number, size: number, alpha: number): void {
  'worklet'
  if (!text || size < 6) return
  const { canvas, fill, stroke, font } = b
  const k = size / font.getSize()
  const w = font.getGlyphWidths(font.getGlyphIDs(text)).reduce((sum, g) => sum + g, 0)
  canvas.save()
  canvas.translate(x - (w * k) / 2, y + size * 0.35)
  canvas.scale(k, k)
  stroke.setStrokeWidth(font.getSize() * 0.22)
  stroke.setColor(NIGHT)
  stroke.setAlphaf(alpha)
  canvas.drawText(text, 0, 0, stroke, font)
  fill.setColor(WHITE)
  fill.setAlphaf(alpha)
  canvas.drawText(text, 0, 0, fill, font)
  fill.setAlphaf(1)
  stroke.setAlphaf(1)
  canvas.restore()
}

/** Éclat d'une note sur la ligne de jeu ; `age` en secondes réelles. */
export function burst(b: Brush, x: number, y: number, color: SkColor, age: number, seed: number, size: number): void {
  'worklet'
  b.canvas.save()
  b.canvas.translate(x, y)
  b.canvas.scale(size, size)
  drawBurst(b.canvas, 0, 0, color, age, false, seed, b.fill, b.stroke)
  b.canvas.restore()
}

/** Point de l'instrument à l'écran. */
export const place = (b: Brush, p: Spot): Spot => {
  'worklet'
  return { x: b.cx + p.x, y: b.horizon + p.y, k: p.k }
}
