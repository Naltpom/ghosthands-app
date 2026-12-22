import { PaintStyle, Skia, TileMode, type SkCanvas, type SkFont } from '@shopify/react-native-skia'
import { colors } from '../../ui/theme'
import { lowerBound } from '../common/time'
import { isBlack, keyPos, PIANO_HIGH, PIANO_LOW } from './model'

/** Ce qu'il faut pour dessiner une image du piano ; les tableaux sont parallèles, triés par début de note. */
export interface PianoScene {
  now: number
  viewRate: number
  width: number
  height: number
  real: boolean
  alpha: number
  /** Couleur de chaque main. */
  colors: string[]
  ts: number[]
  ds: number[]
  pitches: number[]
  /** 0 main gauche, 1 main droite. */
  parts: number[]
  fingers: number[]
  maxD: number
  active: boolean[]
  camT: number[]
  camLo: number[]
  camHi: number[]
  beats: number[]
  beatsPerBar: number
}

const VISIBLE_REAL_SECONDS = 2.6
const FLASH_REAL_SECONDS = 0.35
const WHITES: number[] = []
const BLACKS: number[] = []
for (let p = PIANO_LOW; p <= PIANO_HIGH; p++) (isBlack(p) ? BLACKS : WHITES).push(p)
const WHITE_POS = WHITES.map(keyPos)
const BLACK_POS = BLACKS.map(keyPos)

export function keyboardHeight(height: number): number {
  'worklet'
  return Math.round(Math.min(150, Math.max(92, height * 0.22)))
}

/** Clavier vu de face, notes qui tombent sur leur touche ; le cadrage suit les notes qui viennent. */
export function drawPiano(canvas: SkCanvas, s: PianoScene, font: SkFont): void {
  'worklet'
  const { width, height } = s
  const keyH = keyboardHeight(height)
  const hitY = height - keyH
  const handColors = s.colors
  const whiteKeys = WHITES
  const blackKeys = BLACKS
  const whitePos = WHITE_POS
  const blackPos = BLACK_POS
  const t = s.now
  const slow = Math.max(s.viewRate, 0.3)
  const span = VISIBLE_REAL_SECONDS * slow
  const flash = FLASH_REAL_SECONDS * slow
  const yOf = (at: number) => hitY - ((at - t) / span) * hitY

  const cts = s.camT
  let lo = 30
  let hi = 45
  if (cts.length) {
    const k = Math.min(cts.length - 1, lowerBound(cts, t))
    const j = Math.max(0, k - 1)
    const f = k === j || cts[k] === cts[j] ? 1 : Math.min(1, Math.max(0, (t - cts[j]) / (cts[k] - cts[j])))
    lo = s.camLo[j] + (s.camLo[k] - s.camLo[j]) * f
    hi = s.camHi[j] + (s.camHi[k] - s.camHi[j]) * f
  }
  const kw = width / (hi - lo)
  const xOf = (pos: number) => (pos - lo) * kw
  const blackW = kw * 0.58

  const paint = Skia.Paint()
  paint.setAntiAlias(true)
  const stroke = Skia.Paint()
  stroke.setAntiAlias(true)
  stroke.setStyle(PaintStyle.Stroke)

  const bg = Skia.Paint()
  bg.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(0, hitY),
    s.real ? [Skia.Color('#0B1120'), Skia.Color('#0E1628'), Skia.Color('#121A2C')] : [Skia.Color(colors.highway), Skia.Color(colors.highway), Skia.Color(colors.highway)],
    [0, 0.7, 1], TileMode.Clamp))
  bg.setAlphaf(s.alpha)
  canvas.drawRect(Skia.XYWHRect(0, 0, width, hitY), bg)

  // Repères d'octave (chaque do) qui prolongent le clavier vers le haut.
  for (let i = 0; i < whiteKeys.length; i++) {
    if (whiteKeys[i] % 12 !== 0) continue
    const x = xOf(whitePos[i])
    if (x < -1 || x > width + 1) continue
    paint.setColor(Skia.Color(s.real ? 'rgba(148,163,184,0.10)' : 'rgba(148,163,184,0.16)'))
    canvas.drawRect(Skia.XYWHRect(x - 0.5, 0, 1, hitY), paint)
  }

  const bs = s.beats
  for (let b = lowerBound(bs, t); b < bs.length && bs[b] <= t + span; b++) {
    const bar = b % s.beatsPerBar === 0
    paint.setColor(Skia.Color(bar ? 'rgba(148,163,184,0.18)' : 'rgba(148,163,184,0.06)'))
    canvas.drawRect(Skia.XYWHRect(0, yOf(bs[b]) - (bar ? 1 : 0.5), width, bar ? 2 : 1), paint)
  }

  const lit = new Array<number>(PIANO_HIGH + 1).fill(-1)
  const litAge = new Array<number>(PIANO_HIGH + 1).fill(1)
  const tl = s.ts
  const start = lowerBound(tl, t - s.maxD)
  for (let i = start; i < tl.length && tl[i] <= t + span; i++) {
    const end = tl[i] + s.ds[i]
    if (end < t) continue
    const p = s.pitches[i]
    const part = s.parts[i]
    const on = part >= 0 && s.active[part]
    const black = isBlack(p)
    const pos = keyPos(p)
    const w = black ? blackW * 0.92 : kw * 0.84
    const x = black ? xOf(pos) + kw / 2 - w / 2 : xOf(pos) + (kw - w) / 2
    if (x + w < 0 || x > width) continue
    const color = handColors[part >= 0 ? part : 1]
    if (tl[i] <= t && on) { lit[p] = part; litAge[p] = Math.min(litAge[p], (t - tl[i]) / flash) }
    const yTop = Math.max(0, yOf(end))
    const yBot = Math.min(hitY, yOf(tl[i]))
    if (yBot - yTop < 1) continue
    const r = Math.min(6, w / 2.5)
    const rect = Skia.RRectXY(Skia.XYWHRect(x, yTop, w, yBot - yTop), r, r)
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
      fill.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(x, 0), Skia.Point(x + w, 0),
        [Skia.Color(color), Skia.Color('rgba(255,255,255,0.92)'), Skia.Color(color)], [0, 0.18, 0.55], TileMode.Clamp))
      canvas.drawRRect(rect, fill)
      paint.setColor(Skia.Color(color))
      paint.setAlphaf(0.55)
      canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(x + w * 0.35, yTop + 2, w * 0.62, yBot - yTop - 4), r, r), paint)
      paint.setAlphaf(1)
      stroke.setStrokeWidth(1)
      stroke.setColor(Skia.Color('rgba(255,255,255,0.45)'))
      canvas.drawRRect(rect, stroke)
    } else {
      paint.setColor(Skia.Color(color))
      canvas.drawRRect(rect, paint)
    }
    const finger = s.fingers[i]
    if (finger > 0 && w >= 11 && yBot - yTop >= 16 && yBot > 14) {
      paint.setColor(Skia.Color(s.real ? '#0B1120' : '#0F172A'))
      canvas.drawText(String(finger), x + w / 2 - 3.2, yBot - 5, paint, font)
    }
  }

  // Ligne de frappe : feutre rouge du piano ou simple trait.
  if (s.real) {
    const felt = Skia.Paint()
    felt.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, hitY - 6), Skia.Point(0, hitY),
      [Skia.Color('#7F1D2D'), Skia.Color('#4C0F1B')], null, TileMode.Clamp))
    canvas.drawRect(Skia.XYWHRect(0, hitY - 6, width, 6), felt)
  } else {
    paint.setColor(Skia.Color('rgba(125,211,252,0.6)'))
    canvas.drawRect(Skia.XYWHRect(0, hitY - 1, width, 2), paint)
  }

  // Touches blanches.
  const whiteFill = Skia.Paint()
  whiteFill.setAntiAlias(true)
  if (s.real) {
    whiteFill.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, hitY), Skia.Point(0, height),
      [Skia.Color('#D8D3C8'), Skia.Color('#FBFAF6'), Skia.Color('#F3F0E8'), Skia.Color('#DCD6CA')], [0, 0.06, 0.86, 1], TileMode.Clamp))
  } else whiteFill.setColor(Skia.Color('#E2E8F0'))
  const gap = Math.max(1.5, kw * 0.08)
  paint.setColor(Skia.Color(s.real ? '#121214' : '#0B1120'))
  canvas.drawRect(Skia.XYWHRect(0, hitY, width, keyH), paint)
  for (let i = 0; i < whiteKeys.length; i++) {
    const x = xOf(whitePos[i])
    if (x + kw < 0 || x > width) continue
    const p = whiteKeys[i]
    const rect = Skia.RRectXY(Skia.XYWHRect(x + gap / 2, hitY, kw - gap, keyH - 2), s.real ? 3 : 4, s.real ? 3 : 4)
    const who = lit[p]
    if (who >= 0) {
      const f = 1 - Math.min(1, litAge[p])
      const press = Skia.Paint()
      press.setAntiAlias(true)
      press.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, hitY), Skia.Point(0, height),
        [Skia.Color(handColors[who]), Skia.Color(s.real ? '#FFF7E6' : handColors[who])], [0, s.real ? 1 : 0], TileMode.Clamp))
      canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(x + gap / 2, hitY + (s.real ? 2 : 0), kw - gap, keyH - (s.real ? 4 : 2)), 3, 3), press)
      if (f > 0) {
        const glow = Skia.Paint()
        glow.setShader(Skia.Shader.MakeRadialGradient(Skia.Point(x + kw / 2, hitY), kw * 1.6,
          [Skia.Color(handColors[who]), Skia.Color('rgba(0,0,0,0)')], null, TileMode.Clamp))
        glow.setAlphaf(0.6 * f)
        canvas.drawCircle(x + kw / 2, hitY, kw * 1.6, glow)
      }
    } else canvas.drawRRect(rect, whiteFill)
    if (s.real && p % 12 === 0 && kw > 14) {
      paint.setColor(Skia.Color('rgba(30,41,59,0.45)'))
      canvas.drawText(`C${Math.floor(p / 12) - 1}`, x + kw / 2 - 7, height - 10, paint, font)
    }
  }

  // Touches noires, avec leur ombre sur les blanches.
  const blackH = keyH * 0.62
  const blackFill = Skia.Paint()
  blackFill.setAntiAlias(true)
  if (s.real) {
    blackFill.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, hitY), Skia.Point(0, hitY + blackH),
      [Skia.Color('#050506'), Skia.Color('#26262B'), Skia.Color('#111114')], [0, 0.84, 1], TileMode.Clamp))
  } else blackFill.setColor(Skia.Color('#1E293B'))
  for (let i = 0; i < blackKeys.length; i++) {
    const cx = xOf(blackPos[i]) + kw / 2
    const x = cx - blackW / 2
    if (x + blackW < 0 || x > width) continue
    const p = blackKeys[i]
    if (s.real) {
      paint.setColor(Skia.Color('rgba(0,0,0,0.28)'))
      canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(x + 2, hitY, blackW, blackH + 4), 3, 3), paint)
    }
    const who = lit[p]
    const rect = Skia.RRectXY(Skia.XYWHRect(x, hitY, blackW, blackH), 2.5, 2.5)
    if (who >= 0) {
      paint.setColor(Skia.Color(handColors[who]))
      canvas.drawRRect(rect, paint)
      if (s.real) {
        paint.setColor(Skia.Color('rgba(0,0,0,0.25)'))
        canvas.drawRect(Skia.XYWHRect(x, hitY + blackH * 0.88, blackW, blackH * 0.12), paint)
      }
    } else {
      canvas.drawRRect(rect, blackFill)
      if (s.real) {
        paint.setColor(Skia.Color('rgba(255,255,255,0.10)'))
        canvas.drawRect(Skia.XYWHRect(x + blackW * 0.18, hitY + 2, Math.max(1, blackW * 0.12), blackH * 0.76), paint)
      }
    }
  }

  if (s.real) {
    const shade = Skia.Paint()
    shade.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, hitY), Skia.Point(0, hitY + 10),
      [Skia.Color('rgba(0,0,0,0.35)'), Skia.Color('rgba(0,0,0,0)')], null, TileMode.Clamp))
    canvas.drawRect(Skia.XYWHRect(0, hitY, width, 10), shade)
  }
  const fade = Skia.Paint()
  fade.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(0, 40),
    [Skia.Color(s.real ? '#0B1120' : colors.highway), Skia.Color('rgba(11,17,32,0)')], null, TileMode.Clamp))
  fade.setAlphaf(s.alpha)
  canvas.drawRect(Skia.XYWHRect(0, 0, width, 40), fade)
}
