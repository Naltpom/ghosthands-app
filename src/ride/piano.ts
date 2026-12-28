import { Skia, TileMode } from '@shopify/react-native-skia'
import { FOCAL } from '../game/slide/track'
import { ink } from '../game/slide/world'
import { lowerBound } from '../instruments/common/time'
import { isBlack, keyPos, PIANO_HIGH, PIANO_LOW } from '../instruments/piano/model'
import { layer, label, place, quad, roadY, type Brush, type RideScene } from './scene'
import { drawRibbons } from './ribbons'
import { SHEETS } from './sheets'
import { HALF_KEYS, HIT_Z, keyX, SCALE, spot } from './view'

/** Touches dans le repère de l'instrument : fond, bout des blanches et des noires, puis hauteurs. */
const BACK = 0.2
const FRONT = 3.2
const BLACK_FRONT = 2.05
const TOP = 0.4
const BLACK_TOP = 0.6
const IVORY = [ink('#B9B0A4'), ink('#F4EFE6'), ink('#FFFDF8')]
const IVORY_EDGE = ink('#A89F92')
const LINE = ink('#4A4350')
const BLACK = ink('#15131C')
const BLACK_FACE = ink('#3A3646')

/** Cadrage du clavier à cet instant, d'après la caméra du morceau (cameraTrack) ; le sol y lit ses repères do et fa. */
export function pianoWindow(s: RideScene): [number, number] {
  'worklet'
  const { camT, camLo, camHi, now } = s
  if (!camT.length) return [30, 45]
  const k = Math.min(camT.length - 1, lowerBound(camT, now))
  const j = Math.max(0, k - 1)
  const f = camT[k] === camT[j] ? 1 : Math.min(1, Math.max(0, (now - camT[j]) / (camT[k] - camT[j])))
  return [camLo[j] + (camLo[k] - camLo[j]) * f, camHi[j] + (camHi[k] - camHi[j]) * f]
}

export function drawPianoRide(b: Brush, s: RideScene): void {
  'worklet'
  const { canvas, fill } = b
  const { colors } = s
  const [lo, hi] = pianoWindow(s)
  const width = (HALF_KEYS * 2) / (hi - lo)
  const lit = new Array<number>(PIANO_HIGH + 1).fill(-1)
  const age = new Array<number>(PIANO_HIGH + 1).fill(9)
  drawRibbons(b, s, i => {
    const x = keyX(s.xs[i], lo, hi)
    const half = width * (s.stops[i] ? 0.3 : 0.45)
    return [x, Math.abs(x) + half > HALF_KEYS + 0.05 ? 0 : half]
  }, (i, a) => {
    const p = s.pitches[i]
    lit[p] = s.hues[i]
    age[p] = Math.min(age[p], a)
  })
  layer(b, SHEETS.piano.pads)
  layer(b, SHEETS.piano.body)

  const at = (pos: number, h: number, z: number) => {
    return place(b, spot(Math.max(-HALF_KEYS, Math.min(HALF_KEYS, ((pos - lo) / (hi - lo) * 2 - 1) * HALF_KEYS)) / SCALE, h, z))
  }
  const slab = (p0: number, p1: number, h: number, z0: number, z1: number) => {
    const [a, c, d, e] = [at(p0, h, z0), at(p1, h, z0), at(p1, h, z1), at(p0, h, z1)]
    return quad([a.x, a.y, c.x, c.y, d.x, d.y, e.x, e.y])
  }
  const face = (p0: number, p1: number, h0: number, h1: number, z: number) => {
    const [a, c, d, e] = [at(p0, h0, z), at(p1, h0, z), at(p1, h1, z), at(p0, h1, z)]
    return quad([a.x, a.y, c.x, c.y, d.x, d.y, e.x, e.y])
  }
  const [y0, y1] = [at(lo, TOP, BACK).y, at(lo, TOP, FRONT).y]
  const ivory = Skia.Paint()
  ivory.setAntiAlias(true)
  ivory.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, y0), Skia.Point(0, y1), IVORY, [0, 0.3, 1], TileMode.Clamp))
  canvas.drawPath(slab(lo, hi, TOP, BACK, FRONT), ivory)
  fill.setColor(IVORY_EDGE)
  canvas.drawPath(face(lo, hi, TOP, TOP - 0.2, FRONT), fill)

  const lines = Skia.PathBuilder.Make()
  for (let p = PIANO_LOW; p <= PIANO_HIGH; p++) {
    const pos = keyPos(p)
    if (isBlack(p) || pos + 1 <= lo || pos >= hi) continue
    if (lit[p] >= 0) {
      const f = 0.55 + 0.45 * Math.exp(-7 * age[p])
      fill.setColor(colors[lit[p]])
      fill.setAlphaf(f)
      canvas.drawPath(slab(pos, pos + 1, TOP, BACK, FRONT), fill)
      fill.setAlphaf(1)
    }
    if (pos > lo) {
      const [a, e, g] = [at(pos, TOP, BACK), at(pos, TOP, FRONT), at(pos, TOP - 0.2, FRONT)]
      lines.moveTo(a.x - 0.35, a.y).lineTo(a.x + 0.35, a.y).lineTo(e.x + 0.7, e.y).lineTo(g.x + 0.7, g.y).lineTo(g.x - 0.7, g.y).lineTo(e.x - 0.7, e.y).close()
    }
    if (p % 12 === 0 && pos > lo && pos + 1 < hi) {
      const c = at(pos + 0.5, TOP, FRONT - 0.32)
      label(b, 'C', c.x, c.y, Math.min(9, width * 26), 0.85)
    }
  }
  fill.setColor(LINE)
  canvas.drawPath(lines.build(), fill)

  const tops = Skia.PathBuilder.Make()
  const faces = Skia.PathBuilder.Make()
  for (let p = PIANO_LOW; p <= PIANO_HIGH; p++) {
    if (!isBlack(p)) continue
    const mid = keyPos(p) + 0.5
    if (mid + 0.29 <= lo || mid - 0.29 >= hi) continue
    tops.addPath(slab(mid - 0.29, mid + 0.29, BLACK_TOP, BACK, BLACK_FRONT))
    faces.addPath(face(mid - 0.29, mid + 0.29, BLACK_TOP, TOP, BLACK_FRONT))
  }
  fill.setColor(BLACK_FACE)
  canvas.drawPath(faces.build(), fill)
  fill.setColor(BLACK)
  canvas.drawPath(tops.build(), fill)
  for (let p = PIANO_LOW; p <= PIANO_HIGH; p++) {
    const mid = keyPos(p) + 0.5
    if (lit[p] < 0 || !isBlack(p) || mid + 0.29 <= lo || mid - 0.29 >= hi) continue
    fill.setColor(colors[lit[p]])
    canvas.drawPath(slab(mid - 0.27, mid + 0.27, BLACK_TOP - 0.05, BACK, BLACK_FRONT), fill)
  }

  // Faisceau de chaque touche enfoncée, vers la piste.
  for (let p = PIANO_LOW; p <= PIANO_HIGH; p++) {
    if (lit[p] < 0) continue
    const x = keyX(keyPos(p), lo, hi)
    const f = 0.25 + 0.6 * Math.exp(-6 * age[p])
    const [near, far] = [HIT_Z, HIT_Z + 3]
    const c = colors[lit[p]]
    const beam = Skia.Paint()
    beam.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, roadY(b, near)), Skia.Point(0, roadY(b, far)),
      [c, Float32Array.of(c[0], c[1], c[2], 0)], null, TileMode.Clamp))
    beam.setAlphaf(f)
    const [l, r] = [(x - width * 0.45) * FOCAL, (x + width * 0.45) * FOCAL]
    canvas.drawPath(quad([b.cx + l / near, roadY(b, near), b.cx + r / near, roadY(b, near), b.cx + r / far, roadY(b, far), b.cx + l / far, roadY(b, far)]), beam)
  }
}
