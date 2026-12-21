import { PaintStyle, Skia, TileMode, type SkCanvas, type SkFont, type SkPicture } from '@shopify/react-native-skia'
import { colors } from '../../ui/theme'
import { lowerBound } from '../common/time'
import { fingerAt, stopAt, type StringsSpec } from './model'

/** Ce qu'il faut pour dessiner une image du manche ; les tableaux sont parallèles, triés par début de note. */
export interface NeckScene {
  now: number
  viewRate: number
  width: number
  height: number
  real: boolean
  alpha: number
  g: Geometry
  colors: string[]
  ts: number[]
  ds: number[]
  rows: number[]
  stops: number[]
  fingers: number[]
  gestures: number[]
  /** Index de la partie de chaque note (-1 : toujours montrée). */
  parts: number[]
  maxD: number
  active: boolean[]
  handT: number[]
  handPos: number[]
  beats: number[]
  beatsPerBar: number
}

const VISIBLE_REAL_SECONDS = 2.4
const FLASH_REAL_SECONDS = 0.3
const OPEN_W = 30
const EDGE = 12
const INLAYS = [3, 5, 7, 9, 15, 17, 19, 21]
const TAPES = [2, 4, 5, 7]

export interface Geometry { neckTop: number; neckH: number; rowGap: number; nutX: number; endX: number; span: number; frets: boolean }

export function rowY(g: Geometry, row: number): number {
  'worklet'
  return g.neckTop + EDGE + g.rowGap * (row + 0.5)
}

export function xOf(g: Geometry, stop: number): number {
  'worklet'
  if (stop <= 0) return OPEN_W / 2
  return g.nutX + (fingerAt(stop, g.frets) / stopAt(g.span)) * (g.endX - g.nutX)
}

export function fretX(g: Geometry, n: number): number {
  'worklet'
  return g.nutX + (stopAt(n) / stopAt(g.span)) * (g.endX - g.nutX)
}

/** Manche, frettes, incrustations et cordes : dessinés une fois par taille et par style. */
export function drawNeck(canvas: SkCanvas, g: Geometry, spec: StringsSpec, real: boolean, width: number, font: SkFont): void {
  const paint = Skia.Paint()
  paint.setAntiAlias(true)
  const top = g.neckTop
  const bottom = g.neckTop + g.neckH
  if (real) {
    const wood = Skia.Paint()
    wood.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, top), Skia.Point(0, bottom),
      spec.frets ? [Skia.Color('#2B1A12'), Skia.Color('#43291B'), Skia.Color('#2E1C13')] : [Skia.Color('#0E0C0A'), Skia.Color('#1C1915'), Skia.Color('#0C0A08')],
      [0, 0.45, 1], TileMode.Clamp))
    canvas.drawRect(Skia.XYWHRect(g.nutX, top, g.endX - g.nutX + 6, g.neckH), wood)
    // Fil du bois : traits fins pseudo-aléatoires, stables d'une image à l'autre.
    let seed = 7
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
    for (let i = 0; i < 46; i++) {
      const y = top + rand() * g.neckH
      paint.setColor(Skia.Color(rand() > 0.5 ? 'rgba(255,220,180,0.05)' : 'rgba(0,0,0,0.16)'))
      canvas.drawRect(Skia.XYWHRect(g.nutX + rand() * 40, y, (g.endX - g.nutX) * (0.4 + rand() * 0.6), 0.6 + rand()), paint)
    }
    paint.setColor(Skia.Color(spec.frets ? '#E9DFC9' : '#2A2622'))
    canvas.drawRect(Skia.XYWHRect(g.nutX, top, g.endX - g.nutX + 6, 1.5), paint)
    canvas.drawRect(Skia.XYWHRect(g.nutX, bottom - 1.5, g.endX - g.nutX + 6, 1.5), paint)
    const shadow = Skia.Paint()
    shadow.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, bottom), Skia.Point(0, bottom + 8),
      [Skia.Color('rgba(0,0,0,0.45)'), Skia.Color('rgba(0,0,0,0)')], null, TileMode.Clamp))
    canvas.drawRect(Skia.XYWHRect(g.nutX, bottom, g.endX - g.nutX + 6, 8), shadow)
  } else {
    paint.setColor(Skia.Color('#111A2E'))
    canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(g.nutX, top, g.endX - g.nutX + 6, g.neckH), 6, 6), paint)
  }

  const mid = (top + bottom) / 2
  if (spec.frets) {
    for (let n = 1; n <= g.span; n++) {
      if (!INLAYS.includes(n) && n !== 12 && n !== 24) continue
      const cx = (fretX(g, n - 1) + fretX(g, n)) / 2
      const r = Math.min(4.5, (fretX(g, n) - fretX(g, n - 1)) * 0.16)
      const ys = n % 12 === 0 ? [top + g.neckH * 0.3, bottom - g.neckH * 0.3] : [mid]
      for (const cy of ys) {
        if (real) {
          const pearl = Skia.Paint()
          pearl.setAntiAlias(true)
          pearl.setShader(Skia.Shader.MakeRadialGradient(Skia.Point(cx - r * 0.3, cy - r * 0.3), r * 1.3,
            [Skia.Color('#FFFDF7'), Skia.Color('#D7CDBB'), Skia.Color('#A99F8E')], [0, 0.6, 1], TileMode.Clamp))
          canvas.drawCircle(cx, cy, r, pearl)
        } else {
          paint.setColor(Skia.Color('#334155'))
          canvas.drawCircle(cx, cy, r * 0.8, paint)
        }
      }
    }
    for (let n = 1; n <= g.span; n++) {
      const x = fretX(g, n)
      if (real) {
        const wire = Skia.Paint()
        wire.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(x - 1.5, 0), Skia.Point(x + 1.5, 0),
          [Skia.Color('#6B7280'), Skia.Color('#F3F4F6'), Skia.Color('#9CA3AF')], [0, 0.45, 1], TileMode.Clamp))
        canvas.drawRect(Skia.XYWHRect(x - 1.5, top + 1, 3, g.neckH - 2), wire)
      } else {
        paint.setColor(Skia.Color('#334155'))
        canvas.drawRect(Skia.XYWHRect(x - 0.75, top, 1.5, g.neckH), paint)
      }
    }
  } else {
    for (const n of TAPES) {
      if (n > g.span) continue
      paint.setColor(Skia.Color(real ? 'rgba(240,235,225,0.16)' : 'rgba(148,163,184,0.18)'))
      canvas.drawRect(Skia.XYWHRect(fretX(g, n) - 1, top + 3, 2, g.neckH - 6), paint)
    }
  }

  // Sillet.
  paint.setColor(Skia.Color(real ? (spec.frets ? '#EFE6D2' : '#24201B') : '#475569'))
  canvas.drawRect(Skia.XYWHRect(g.nutX - 4, top, 5, g.neckH), paint)

  for (let r = 0; r < spec.open.length; r++) {
    const y = rowY(g, r)
    const thick = 0.9 + (r / Math.max(1, spec.open.length - 1)) * (spec.frets ? 1.9 : 1.3)
    if (real) {
      paint.setColor(Skia.Color('rgba(0,0,0,0.5)'))
      canvas.drawRect(Skia.XYWHRect(g.nutX - 4, y + thick * 0.8, width - g.nutX + 4, thick), paint)
      const wound = spec.frets ? r >= 3 : r === spec.open.length - 1
      const s = Skia.Paint()
      s.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, y - thick / 2), Skia.Point(0, y + thick / 2),
        wound ? [Skia.Color('#8A6B3C'), Skia.Color('#E6C98F'), Skia.Color('#7A5C31')] : [Skia.Color('#8B9198'), Skia.Color('#F8FAFC'), Skia.Color('#9AA1A9')],
        [0, 0.45, 1], TileMode.Clamp))
      canvas.drawRect(Skia.XYWHRect(g.nutX - 4, y - thick / 2, width - g.nutX + 4, thick), s)
    } else {
      paint.setColor(Skia.Color(spec.colors[r]))
      paint.setAlphaf(0.45)
      canvas.drawRect(Skia.XYWHRect(g.nutX - 4, y - thick / 2, width - g.nutX + 4, Math.max(1, thick * 0.8)), paint)
      paint.setAlphaf(1)
    }
    paint.setColor(Skia.Color(spec.colors[r]))
    canvas.drawText(spec.names[r], OPEN_W / 2 - 4, y + 4, paint, font)
  }
}

export function geometry(spec: StringsSpec, width: number, height: number): Geometry {
  const rowGap = spec.frets ? 19 : 24
  const neckH = rowGap * spec.open.length + EDGE * 2
  return { neckTop: height - neckH - 10, neckH, rowGap, nutX: OPEN_W, endX: width - 6, span: spec.span, frets: spec.frets }
}

/** Une image : notes qui tombent sur leur case, de la couleur de leur corde, puis doigt posé et corde qui vibre. */
export function drawStrings(canvas: SkCanvas, s: NeckScene, neck: SkPicture, font: SkFont): void {
  'worklet'
  const { width, height, g } = s
  const hitY = g.neckTop
  const stringColors = s.colors
  const columns: number[] = []
  for (let n = 0; n <= g.span; n++) columns.push(n === 0 ? OPEN_W : fretX(g, n))
  const t = s.now
  const slow = Math.max(s.viewRate, 0.3)
  const span = VISIBLE_REAL_SECONDS * slow
  const flash = FLASH_REAL_SECONDS * slow
  const yOf = (at: number) => hitY - ((at - t) / span) * hitY
  const paint = Skia.Paint()
  paint.setAntiAlias(true)
  const stroke = Skia.Paint()
  stroke.setAntiAlias(true)
  stroke.setStyle(PaintStyle.Stroke)

  const bg = Skia.Paint()
  bg.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(0, height),
    s.real ? [Skia.Color('#0B1120'), Skia.Color('#101828'), Skia.Color('#0A0F1A')] : [Skia.Color(colors.highway), Skia.Color(colors.highway), Skia.Color(colors.highway)],
    [0, 0.75, 1], TileMode.Clamp))
  bg.setAlphaf(s.alpha)
  canvas.drawRect(Skia.XYWHRect(0, 0, width, height), bg)

  // Colonnes des cases qui prolongent le manche vers le haut.
  for (let n = 0; n < columns.length; n++) {
    paint.setColor(Skia.Color(s.real ? 'rgba(148,163,184,0.07)' : 'rgba(148,163,184,0.12)'))
    canvas.drawRect(Skia.XYWHRect(columns[n] - 0.5, 0, 1, hitY), paint)
  }
  const bs = s.beats
  for (let b = lowerBound(bs, t); b < bs.length && bs[b] <= t + span; b++) {
    const bar = b % s.beatsPerBar === 0
    paint.setColor(Skia.Color(bar ? 'rgba(148,163,184,0.18)' : 'rgba(148,163,184,0.06)'))
    canvas.drawRect(Skia.XYWHRect(0, yOf(bs[b]) - (bar ? 1 : 0.5), width, bar ? 2 : 1), paint)
  }
  paint.setColor(Skia.Color('rgba(125,211,252,0.55)'))
  canvas.drawRect(Skia.XYWHRect(0, hitY - 1, width, 2), paint)

  canvas.drawPicture(neck)

  // Position de la main gauche : quatre cases à partir de l'index.
  const hts = s.handT
  if (hts.length && g.frets) {
    const k = Math.max(0, lowerBound(hts, t + 0.001) - 1)
    const pos = s.handPos[k]
    if (pos > 0) {
      const x0 = xOf(g, pos) - (xOf(g, pos) - xOf(g, Math.max(1, pos - 1))) * 0.7
      const x1 = Math.min(g.endX, xOf(g, pos + 3) + 6)
      paint.setColor(Skia.Color('rgba(125,211,252,0.10)'))
      canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(x0, g.neckTop + 2, x1 - x0, g.neckH - 4), 8, 8), paint)
    }
  }

  const tl = s.ts
  const start = lowerBound(tl, t - s.maxD)
  const gem = Math.max(18, Math.min(28, g.rowGap * 1.2))
  for (let i = start; i < tl.length && tl[i] <= t + span; i++) {
    const end = tl[i] + s.ds[i]
    if (end < t) continue
    const row = s.rows[i]
    const stop = s.stops[i]
    const part = s.parts[i]
    const on = part < 0 || s.active[part]
    const color = stringColors[row] ?? '#E2E8F0'
    const x = xOf(g, stop)
    const y = rowY(g, row)
    if (tl[i] <= t) {
      if (!on) continue
      const age = (t - tl[i]) / flash
      const f = 1 - Math.min(1, age)
      const left = stop > 0 ? x : g.nutX
      const wobble = Math.sin(t * 90 + row) * 1.2 * Math.max(0.2, f)
      paint.setColor(Skia.Color(color))
      paint.setAlphaf(0.75)
      canvas.drawRect(Skia.XYWHRect(left, y - 1 + wobble, width - left, 2.2), paint)
      paint.setAlphaf(1)
      const r = g.rowGap * 0.46
      if (f > 0 || s.real) {
        const glow = Skia.Paint()
        glow.setShader(Skia.Shader.MakeRadialGradient(Skia.Point(x, y), r * 2.6,
          [Skia.Color(color), Skia.Color('rgba(0,0,0,0)')], null, TileMode.Clamp))
        glow.setAlphaf(0.25 + 0.45 * f)
        canvas.drawCircle(x, y, r * 2.6, glow)
      }
      if (stop > 0) {
        paint.setColor(Skia.Color(color))
        canvas.drawCircle(x, y, r, paint)
        if (s.real) {
          stroke.setStrokeWidth(1.5)
          stroke.setColor(Skia.Color('rgba(255,255,255,0.7)'))
          canvas.drawCircle(x, y, r, stroke)
        }
        const finger = s.fingers[i]
        if (finger > 0) {
          paint.setColor(Skia.Color('#0B1120'))
          canvas.drawText(String(finger), x - 3.2, y + 4, paint, font)
        }
      } else {
        stroke.setStrokeWidth(2)
        stroke.setColor(Skia.Color(color))
        canvas.drawCircle(x, y, r, stroke)
      }
      continue
    }
    const yHead = yOf(tl[i])
    const yTail = Math.max(0, yOf(end))
    const w = stop > 0 ? Math.min(gem, Math.max(14, (xOf(g, stop + 1) - xOf(g, stop)) * 0.9)) : gem
    if (yHead - yTail > gem) {
      paint.setColor(Skia.Color(color))
      paint.setAlphaf(on ? 0.4 : 0.15)
      canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(x - 2.5, yTail, 5, yHead - yTail - gem / 2), 2.5, 2.5), paint)
      paint.setAlphaf(1)
    }
    const rect = Skia.RRectXY(Skia.XYWHRect(x - w / 2, yHead - gem / 2 - 6, w, gem * 0.8), 6, 6)
    if (!on) {
      stroke.setStrokeWidth(1.25)
      stroke.setColor(Skia.Color(color))
      stroke.setAlphaf(0.35)
      canvas.drawRRect(rect, stroke)
      continue
    }
    if (s.real) {
      const fill = Skia.Paint()
      fill.setAntiAlias(true)
      fill.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, yHead - gem / 2 - 6), Skia.Point(0, yHead + gem * 0.3 - 6),
        [Skia.Color('rgba(255,255,255,0.95)'), Skia.Color(color), Skia.Color(color)], [0, 0.35, 1], TileMode.Clamp))
      canvas.drawRRect(rect, fill)
    } else {
      paint.setColor(Skia.Color(color))
      canvas.drawRRect(rect, paint)
    }
    const label = g.frets ? stop : s.fingers[i]
    if (label >= 0) {
      paint.setColor(Skia.Color('#0B1120'))
      canvas.drawText(String(label), x - (label >= 10 ? 6.5 : 3.2), yHead - 3, paint, font)
    }
    const bow = g.frets ? 0 : s.gestures[i]
    if (bow !== 0) {
      // Signe d'archet au-dessus de la note : ⊓ tiré, V poussé.
      const bx = x
      const by = yHead - gem / 2 - 12
      stroke.setStrokeWidth(1.6)
      stroke.setColor(Skia.Color(colors.text))
      stroke.setAlphaf(0.9)
      if (bow === 1) {
        canvas.drawLine(bx - 4, by + 3, bx - 4, by - 3, stroke)
        canvas.drawLine(bx - 4, by - 3, bx + 4, by - 3, stroke)
        canvas.drawLine(bx + 4, by - 3, bx + 4, by + 3, stroke)
      } else {
        canvas.drawLine(bx - 4, by - 3, bx, by + 3, stroke)
        canvas.drawLine(bx, by + 3, bx + 4, by - 3, stroke)
      }
    }
  }

  const fade = Skia.Paint()
  fade.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(0, 40),
    [Skia.Color(s.real ? '#0B1120' : colors.highway), Skia.Color('rgba(11,17,32,0)')], null, TileMode.Clamp))
  fade.setAlphaf(s.alpha)
  canvas.drawRect(Skia.XYWHRect(0, 0, width, 40), fade)
}
