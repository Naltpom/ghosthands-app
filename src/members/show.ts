import { track } from './track.ts'

/** Le film : quatre coups de baguettes, un roulement qui gonfle le numéro, l'explosion, puis un rythme calme. Les
 * chiffres sont posés image par image sur la caméra du film (`track.json`, calculé avec lui). Temps en secondes. */
export const FPS = 60
export const BOOM = 4.05
/** À partir d'ici la caméra ne bouge plus et le rythme se répète jusqu'à la fin du fichier, `END`. */
export const STILL = 6.55
export const END = 14.55
export const FILM = { width: 720, height: 1558 }

/** Images d'un chiffre : `FLAT` états du plat au gonflé, puis un tour lent de `TURN` images. */
export const FLAT = 5
export const TURN = 9
const MID = (TURN - 1) / 2

const WIDTH = { digit: 0.88, one: 0.46, space: 0.26 }
export interface Glyph { digit: number; x: number }

/** Place de chaque chiffre autour du centre, en largeurs de case, et largeur totale. */
export function layout(text: string): { glyphs: Glyph[]; width: number } {
  const glyphs: Glyph[] = []
  let x = 0
  for (const c of text) {
    const digit = Number.parseInt(c, 10)
    const w = Number.isNaN(digit) ? WIDTH.space : digit === 1 ? WIDTH.one : WIDTH.digit
    if (!Number.isNaN(digit)) glyphs.push({ digit, x: x + w / 2 })
    x += w
  }
  return { glyphs: glyphs.map(g => ({ ...g, x: g.x - x / 2 })), width: x }
}

/** Numéro de l'image, écrit sous le film au montage, en dix carrés noirs ou blancs, d'après une ligne de
 * points RVBA : le lecteur d'Android ne dit pas laquelle il vient de rendre. */
export const MARK = { cell: 16, bits: 10, row: 1570 }
export const frameOf = (pixels: Uint8Array | Float32Array) => {
  'worklet'
  let n = 0
  for (let i = 0; i < MARK.bits; i++) if (pixels[(i + 0.5) * MARK.cell * 4] > 127) n += 1 << i
  return n
}

/** De 0 à 1 entre `from` et `from + length`, en ralentissant. */
export const ease = (t: number, from: number, length: number) => {
  'worklet'
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, (t - from) / length)), 3)
}

export interface Spot { x: number; y: number; size: number; frame: number; angle: number }

/** Où est le numéro dans l'image (0 à 1), sa taille, l'état de gonflage du chiffre `i` et son inclinaison. */
export const spotAt = (t: number, i: number): Spot => {
  'worklet'
  const at = t * FPS - track.from
  if (at < 0) return { x: 0.5, y: 0.5, size: 0, frame: 0, angle: 0 }
  const last = track.frames.length - 1
  const a = track.frames[Math.min(last, Math.floor(at))]
  const b = track.frames[Math.min(last, Math.floor(at) + 1)]
  const u = at - Math.floor(at)
  const mix = (k: number) => a[k] + (b[k] - a[k]) * u
  const calm = ease(t, BOOM + 0.4, 1.6)
  const s = t - BOOM
  return {
    x: mix(0),
    y: mix(1) + calm * 0.006 * Math.sin(s * 2.1 + i * 1.3),
    size: mix(2),
    frame: s < 0 ? Math.min(FLAT - 1, a[3]) : FLAT + MID + MID * calm * Math.sin(s * 1.5 + i * 0.9),
    angle: s < 0 ? 0.16 * Math.sin(t * 15 + i * 2) * (1 - a[3] / 6) : 0.035 * calm * Math.sin(s * 1.3 + i * 1.7),
  }
}
