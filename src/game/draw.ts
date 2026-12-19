import { PaintStyle, Skia, TileMode, type SkCanvas, type SkPaint, type SkPicture } from '@shopify/react-native-skia'
import { STANDARD } from '../lib/palettes'
import { colors } from '../ui/theme'
import { GOOD, LANE_COUNT } from './model'

export const LANE_COLORS = [...STANDARD.lanes]
export const HIT_SHARE = 0.74
const BURST = 0.28
const PRESS = 0.18

/** Une image du jeu ; `ts`, `ls`, `ms` : début, couloir et note (0 à jouer, 1 parfait, 2 bien, 3 manqué, 4 tenue lâchée) de chaque tuile. */
export interface GameScene {
  now: number
  ts: number[]
  ls: number[]
  ms: number[]
  /** Durée à tenir de chaque tuile (0 : simple touche) et la plus longue, qui borne la recherche. */
  ds: number[]
  maxD: number
  /** Dernier toucher de chaque couloir (heure du morceau). */
  pressed: number[]
  /** Secondes du morceau visibles au-dessus de la ligne. */
  span: number
  width: number
  height: number
  /** Décor fixe (dessous et voile du haut) et pinceaux réutilisés : rien de tout ça n'est recréé à chaque image. */
  under: SkPicture
  over: SkPicture
  paints: Paints
}

export interface Paints { fill: SkPaint; stroke: SkPaint; fx: SkPaint }

export function makePaints(): Paints {
  const fill = Skia.Paint()
  fill.setAntiAlias(true)
  const stroke = Skia.Paint()
  stroke.setAntiAlias(true)
  stroke.setStyle(PaintStyle.Stroke)
  const fx = Skia.Paint()
  fx.setAntiAlias(true)
  return { fill, stroke, fx }
}

interface Frame { width: number; height: number; span: number }

function layout({ width, height, span }: Frame) {
  'worklet'
  const laneW = width / LANE_COUNT
  const hitY = height * HIT_SHARE
  const headH = Math.min(laneW * 0.58, 60)
  return { laneW, hitY, headH, tileW: laneW * 0.78, ringR: Math.min(laneW * 0.32, 34), padTop: hitY - (GOOD / span) * hitY - headH / 2 }
}

const padOf = (l: number, laneW: number, padTop: number, height: number) => {
  'worklet'
  return Skia.RRectXY(Skia.XYWHRect(l * laneW + 4, padTop, laneW - 8, height - padTop - 6), 18, 18)
}

/** Fond, couloirs, zones de tap au repos, ligne de frappe et anneaux : tout ce qui ne bouge pas. */
export function drawUnder(canvas: SkCanvas, f: Frame): void {
  const { width, height } = f
  const { laneW, hitY, ringR, padTop } = layout(f)
  const { fill, stroke, fx } = makePaints()
  fx.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(0, height),
    [Skia.Color('#070B14'), Skia.Color(colors.highway), Skia.Color('#101A30')], [0, 0.7, 1], TileMode.Clamp))
  canvas.drawRect(Skia.XYWHRect(0, 0, width, height), fx)
  fill.setColor(Skia.Color('rgba(148,163,184,0.07)'))
  for (let l = 1; l < LANE_COUNT; l++) canvas.drawRect(Skia.XYWHRect(l * laneW - 0.5, 0, 1, height), fill)
  stroke.setStrokeWidth(1.5)
  for (let l = 0; l < LANE_COUNT; l++) {
    const pad = padOf(l, laneW, padTop, height)
    fill.setColor(Skia.Color(LANE_COLORS[l]))
    fill.setAlphaf(0.07)
    canvas.drawRRect(pad, fill)
    stroke.setColor(Skia.Color(LANE_COLORS[l]))
    stroke.setAlphaf(0.22)
    canvas.drawRRect(pad, stroke)
  }
  fx.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(width, 0),
    [Skia.Color('rgba(238,241,248,0.05)'), Skia.Color('rgba(238,241,248,0.45)'), Skia.Color('rgba(238,241,248,0.05)')], [0, 0.5, 1], TileMode.Clamp))
  canvas.drawRect(Skia.XYWHRect(0, hitY - 1, width, 2), fx)
  stroke.setStrokeWidth(2)
  for (let l = 0; l < LANE_COUNT; l++) {
    stroke.setColor(Skia.Color(LANE_COLORS[l]))
    stroke.setAlphaf(0.5)
    canvas.drawCircle(l * laneW + laneW / 2, hitY, ringR, stroke)
  }
}

/** Voile du haut, par-dessus les fantômes qui arrivent. */
export function drawOver(canvas: SkCanvas, f: Frame): void {
  const fade = Skia.Paint()
  fade.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(0, 56),
    [Skia.Color('#070B14'), Skia.Color('rgba(7,11,20,0)')], null, TileMode.Clamp))
  canvas.drawRect(Skia.XYWHRect(0, 0, f.width, 56), fade)
}

/**
 * Couloirs où tombent les fantômes : une traîne qui s'efface vers le haut, une tête lumineuse, un éclat quand on la touche.
 * En bas, une grande zone de tap par couloir, de la fenêtre de jugement jusqu'au bord : on touche n'importe où dedans.
 */
export function drawGame(canvas: SkCanvas, s: GameScene): void {
  'worklet'
  const { now: t, ts, ls, ms, ds, maxD, pressed, span, width, height, paints } = s
  const { fill, stroke, fx } = paints
  const { laneW, hitY, headH, tileW, ringR, padTop } = layout(s)
  const ghostTrail = Math.min(laneW * 1.3, height * 0.22)
  const yOf = (at: number) => hitY - ((at - t) / span) * hitY
  canvas.drawPicture(s.under)

  stroke.setStrokeWidth(1.5)
  for (let l = 0; l < LANE_COUNT; l++) {
    const age = t - pressed[l]
    const lit = age >= 0 && age <= PRESS ? 1 - age / PRESS : 0
    if (!lit) continue
    const pad = padOf(l, laneW, padTop, height)
    fill.setColor(Skia.Color(LANE_COLORS[l]))
    fill.setAlphaf(0.2 * lit)
    canvas.drawRRect(pad, fill)
    stroke.setColor(Skia.Color(LANE_COLORS[l]))
    stroke.setAlphaf(0.5 * lit)
    canvas.drawRRect(pad, stroke)
    fx.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, padTop), Skia.Point(0, padTop - height * 0.4),
      [Skia.Color(LANE_COLORS[l]), Skia.Color('rgba(0,0,0,0)')], null, TileMode.Clamp))
    fx.setAlphaf(0.24 * lit)
    canvas.drawRect(Skia.XYWHRect(l * laneW, padTop - height * 0.4, laneW, height * 0.4), fx)
  }
  fill.setAlphaf(1)

  let lo = 0
  let hi = ts.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (ts[mid] < t - 0.6 - maxD) lo = mid + 1
    else hi = mid
  }
  for (let i = lo; i < ts.length && ts[i] <= t + span; i++) {
    const lane = ls[i]
    const cx = lane * laneW + laneW / 2
    const mark = ms[i] ?? 0
    const d = ds[i] ?? 0
    const end = ts[i] + d
    if (d > 0 && end > t) {
      const hit = mark === 1 || mark === 2
      const top = Math.max(0, yOf(end))
      const from = hit || mark === 4 ? hitY : Math.min(height, yOf(ts[i]))
      if (from > top) {
        const live = hit || mark === 0
        fx.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, top), Skia.Point(0, from),
          [Skia.Color('rgba(0,0,0,0)'), Skia.Color(live ? LANE_COLORS[lane] : '#475569')], [0, 0.25], TileMode.Clamp))
        fx.setAlphaf(hit ? 0.85 : live ? 0.55 : 0.3)
        const w = tileW * 0.42
        canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(cx - w / 2, top, w, from - top), w / 2, w / 2), fx)
      }
      if (hit) {
        fx.setShader(Skia.Shader.MakeRadialGradient(Skia.Point(cx, hitY), ringR * 2,
          [Skia.Color(LANE_COLORS[lane]), Skia.Color('rgba(0,0,0,0)')], null, TileMode.Clamp))
        fx.setAlphaf(0.5 + 0.2 * Math.sin(t * 18))
        canvas.drawCircle(cx, hitY, ringR * 2, fx)
        continue
      }
    }
    if (ts[i + 1] === ts[i] && !mark && !ms[i + 1]) {
      const y = yOf(ts[i])
      const x2 = ls[i + 1] * laneW + laneW / 2
      fill.setColor(Skia.Color('rgba(238,241,248,0.35)'))
      canvas.drawRect(Skia.XYWHRect(Math.min(cx, x2), y - 1.5, Math.abs(x2 - cx), 3), fill)
    }
    if (mark === 4) continue
    if (mark === 1 || mark === 2) {
      const age = t - ts[i]
      if (age < -0.15 || age > BURST) continue
      const f = Math.min(1, Math.max(0, age / BURST))
      fx.setShader(Skia.Shader.MakeRadialGradient(Skia.Point(cx, hitY), ringR * 2.4,
        [Skia.Color(LANE_COLORS[lane]), Skia.Color('rgba(0,0,0,0)')], null, TileMode.Clamp))
      fx.setAlphaf(0.7 * (1 - f))
      canvas.drawCircle(cx, hitY, ringR * 2.4, fx)
      stroke.setStrokeWidth(mark === 1 ? 3 : 2)
      stroke.setColor(Skia.Color(mark === 1 ? '#FFFFFF' : LANE_COLORS[lane]))
      stroke.setAlphaf(1 - f)
      canvas.drawCircle(cx, hitY, ringR * (1 + f * 0.9), stroke)
      continue
    }
    const y = yOf(ts[i])
    const trail = d > 0 ? 0 : ghostTrail
    if (y - trail > height) continue
    const missed = mark === 3
    const color = missed ? '#475569' : LANE_COLORS[lane]
    if (trail > 0) {
      fx.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, y - trail), Skia.Point(0, y),
        [Skia.Color('rgba(0,0,0,0)'), Skia.Color(color)], null, TileMode.Clamp))
      fx.setAlphaf(missed ? 0.25 : 0.45)
      canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(cx - tileW / 2, y - trail, tileW, trail), tileW / 2, tileW / 2), fx)
    }
    fill.setColor(Skia.Color(color))
    fill.setAlphaf(missed ? 0.5 : 1)
    canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(cx - tileW / 2, y - headH / 2, tileW, headH), headH / 2, headH / 2), fill)
    if (!missed) {
      fill.setColor(Skia.Color('rgba(255,255,255,0.85)'))
      canvas.drawCircle(cx - tileW * 0.14, y - headH * 0.06, headH * 0.09, fill)
      canvas.drawCircle(cx + tileW * 0.14, y - headH * 0.06, headH * 0.09, fill)
    }
    fill.setAlphaf(1)
  }

  canvas.drawPicture(s.over)
}
