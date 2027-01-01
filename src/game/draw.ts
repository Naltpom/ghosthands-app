import { PaintStyle, Skia, TileMode, type SkCanvas, type SkPaint } from '@shopify/react-native-skia'
import { colors } from '../ui/theme'
import { GOOD, LANE_COUNT } from './model'

/** Hauteur de la ligne de frappe et part de l'écran prise au plus par les zones de tap ; en paysage, un tiers, ligne au milieu. */
const HIT_SHARE = 0.74
const WIDE_HIT_SHARE = 0.83
const WIDE_PAD_MAX = 1 / 3

export const hitLine = (width: number, height: number): number => {
  'worklet'
  return height * (width > height ? WIDE_HIT_SHARE : HIT_SHARE)
}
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
  /** Couleur de chaque couloir. */
  colors: string[]
  /** Opacité du fond : moins de 1 laisse voir le fond du morceau. */
  alpha: number
}

interface Paints { fill: SkPaint; stroke: SkPaint; fx: SkPaint }

export function makePaints(): Paints {
  'worklet'
  const fill = Skia.Paint()
  fill.setAntiAlias(true)
  const stroke = Skia.Paint()
  stroke.setAntiAlias(true)
  stroke.setStyle(PaintStyle.Stroke)
  const fx = Skia.Paint()
  fx.setAntiAlias(true)
  return { fill, stroke, fx }
}

type Frame = Pick<GameScene, 'width' | 'height' | 'span' | 'colors' | 'alpha'>

function layout({ width, height, span }: Pick<Frame, 'width' | 'height' | 'span'>) {
  'worklet'
  const laneW = width / LANE_COUNT
  const hitY = hitLine(width, height)
  const headH = Math.min(laneW * 0.58, 60, height * 0.11)
  const reach = hitY - (GOOD / span) * hitY - headH / 2
  return { laneW, hitY, headH, tileW: laneW * 0.78, glowR: Math.min(laneW * 0.32, 34), padTop: width > height ? Math.max(reach, height * (1 - WIDE_PAD_MAX)) : reach }
}

const padOf = (l: number, laneW: number, padTop: number, height: number) => {
  'worklet'
  return Skia.RRectXY(Skia.XYWHRect(l * laneW + 4, padTop, laneW - 8, height - padTop - 6), 18, 18)
}

/** Forme d'un fantôme centré en (`cx`, `y`), agrandie de `grow` de chaque côté : la cible a la même, un Parfait la recouvre. */
const ghostAt = (cx: number, y: number, tileW: number, headH: number, grow = 0) => {
  'worklet'
  const h = headH + grow * 2
  return Skia.RRectXY(Skia.XYWHRect(cx - tileW / 2 - grow, y - h / 2, tileW + grow * 2, h), h / 2, h / 2)
}

/** Fond, couloirs, zones de tap au repos, ligne de frappe et cibles : tout ce qui ne bouge pas. */
function drawUnder(canvas: SkCanvas, f: Frame, { fill, stroke, fx }: Paints): void {
  'worklet'
  const { width, height, colors: laneColors } = f
  const { laneW, hitY, headH, tileW, padTop } = layout(f)
  fx.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(0, height),
    [Skia.Color('#070B14'), Skia.Color(colors.highway), Skia.Color('#101A30')], [0, 0.7, 1], TileMode.Clamp))
  fx.setAlphaf(f.alpha)
  canvas.drawRect(Skia.XYWHRect(0, 0, width, height), fx)
  fx.setAlphaf(1)
  fill.setColor(Skia.Color('rgba(148,163,184,0.07)'))
  for (let l = 1; l < LANE_COUNT; l++) canvas.drawRect(Skia.XYWHRect(l * laneW - 0.5, 0, 1, height), fill)
  stroke.setStrokeWidth(1.5)
  for (let l = 0; l < LANE_COUNT; l++) {
    const pad = padOf(l, laneW, padTop, height)
    fill.setColor(Skia.Color(laneColors[l]))
    fill.setAlphaf(0.07)
    canvas.drawRRect(pad, fill)
    stroke.setColor(Skia.Color(laneColors[l]))
    stroke.setAlphaf(0.22)
    canvas.drawRRect(pad, stroke)
  }
  fx.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(width, 0),
    [Skia.Color('rgba(238,241,248,0.05)'), Skia.Color('rgba(238,241,248,0.45)'), Skia.Color('rgba(238,241,248,0.05)')], [0, 0.5, 1], TileMode.Clamp))
  canvas.drawRect(Skia.XYWHRect(0, hitY - 1, width, 2), fx)
  stroke.setStrokeWidth(2)
  for (let l = 0; l < LANE_COUNT; l++) {
    stroke.setColor(Skia.Color(laneColors[l]))
    stroke.setAlphaf(0.5)
    canvas.drawRRect(ghostAt(l * laneW + laneW / 2, hitY, tileW, headH), stroke)
  }
}

/** Voile du haut, par-dessus les fantômes qui arrivent. */
function drawOver(canvas: SkCanvas, f: Frame): void {
  'worklet'
  const fade = Skia.Paint()
  fade.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(0, 56),
    [Skia.Color('#070B14'), Skia.Color('rgba(7,11,20,0)')], null, TileMode.Clamp))
  fade.setAlphaf(f.alpha)
  canvas.drawRect(Skia.XYWHRect(0, 0, f.width, 56), fade)
}

/**
 * Couloirs où tombent les fantômes : une traîne qui s'efface vers le haut, une tête lumineuse, un éclat quand on la touche.
 * En bas, une grande zone de tap par couloir, de la fenêtre de jugement jusqu'au bord : on touche n'importe où dedans.
 */
export function drawGame(canvas: SkCanvas, s: GameScene): void {
  'worklet'
  const { now: t, ts, ls, ms, ds, maxD, pressed, span, width, height, colors: laneColors } = s
  const paints = makePaints()
  const { fill, stroke, fx } = paints
  const { laneW, hitY, headH, tileW, glowR, padTop } = layout(s)
  const ghostTrail = Math.min(laneW * 1.3, height * 0.22)
  const yOf = (at: number) => hitY - ((at - t) / span) * hitY
  drawUnder(canvas, s, paints)

  stroke.setStrokeWidth(1.5)
  for (let l = 0; l < LANE_COUNT; l++) {
    const age = t - pressed[l]
    const lit = age >= 0 && age <= PRESS ? 1 - age / PRESS : 0
    if (!lit) continue
    const pad = padOf(l, laneW, padTop, height)
    fill.setColor(Skia.Color(laneColors[l]))
    fill.setAlphaf(0.2 * lit)
    canvas.drawRRect(pad, fill)
    stroke.setColor(Skia.Color(laneColors[l]))
    stroke.setAlphaf(0.5 * lit)
    canvas.drawRRect(pad, stroke)
    fx.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, padTop), Skia.Point(0, padTop - height * 0.4),
      [Skia.Color(laneColors[l]), Skia.Color('rgba(0,0,0,0)')], null, TileMode.Clamp))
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
          [Skia.Color('rgba(0,0,0,0)'), Skia.Color(live ? laneColors[lane] : '#475569')], [0, 0.25], TileMode.Clamp))
        fx.setAlphaf(hit ? 0.85 : live ? 0.55 : 0.3)
        const w = tileW * 0.42
        canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(cx - w / 2, top, w, from - top), w / 2, w / 2), fx)
      }
      if (hit) {
        fx.setShader(Skia.Shader.MakeRadialGradient(Skia.Point(cx, hitY), glowR * 2,
          [Skia.Color(laneColors[lane]), Skia.Color('rgba(0,0,0,0)')], null, TileMode.Clamp))
        fx.setAlphaf(0.5 + 0.2 * Math.sin(t * 18))
        canvas.drawCircle(cx, hitY, glowR * 2, fx)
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
      fx.setShader(Skia.Shader.MakeRadialGradient(Skia.Point(cx, hitY), glowR * 2.4,
        [Skia.Color(laneColors[lane]), Skia.Color('rgba(0,0,0,0)')], null, TileMode.Clamp))
      fx.setAlphaf(0.7 * (1 - f))
      canvas.drawCircle(cx, hitY, glowR * 2.4, fx)
      stroke.setStrokeWidth(mark === 1 ? 3 : 2)
      stroke.setColor(Skia.Color(mark === 1 ? '#FFFFFF' : laneColors[lane]))
      stroke.setAlphaf(1 - f)
      canvas.drawRRect(ghostAt(cx, hitY, tileW, headH, f * glowR * 0.5), stroke)
      continue
    }
    const y = yOf(ts[i])
    const trail = d > 0 ? 0 : ghostTrail
    if (y - trail > height) continue
    const missed = mark === 3
    const color = missed ? '#475569' : laneColors[lane]
    if (trail > 0) {
      fx.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, y - trail), Skia.Point(0, y),
        [Skia.Color('rgba(0,0,0,0)'), Skia.Color(color)], null, TileMode.Clamp))
      fx.setAlphaf(missed ? 0.25 : 0.45)
      canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(cx - tileW / 2, y - trail, tileW, trail), tileW / 2, tileW / 2), fx)
    }
    fill.setColor(Skia.Color(color))
    fill.setAlphaf(missed ? 0.5 : 1)
    canvas.drawRRect(ghostAt(cx, y, tileW, headH), fill)
    if (!missed) {
      fill.setColor(Skia.Color('rgba(255,255,255,0.85)'))
      canvas.drawCircle(cx - tileW * 0.14, y - headH * 0.06, headH * 0.09, fill)
      canvas.drawCircle(cx + tileW * 0.14, y - headH * 0.06, headH * 0.09, fill)
    }
    fill.setAlphaf(1)
  }

  drawOver(canvas, s)
}
