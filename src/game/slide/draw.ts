import { FilterMode, MipmapMode, Skia, TileMode, type SkCanvas, type SkColor, type SkImage, type SkPaint } from '@shopify/react-native-skia'
import { lowerBound } from '../../instruments/common/time'
import { makePaints } from '../draw'
import { COMMON, HUES } from './decors'
import { bendAt, dropAt, EYE, FOCAL, frameOf, heading, HIT_Z, LANES, noteZ, pick, SPEED, type LaneCount } from './track'
import { BURST, CREAM, drawBack, drawBurst, drawGround, drawObjects, drawRibbon, drawWeather, groundShader, ink, piece, type WorldArt } from './world'

const TINT = [ink('#F2742B'), ink('#F7C52E'), ink('#8B5CF6'), ink('#1FC8A9')]
const GOLD = ink('#FFE27A')
const MISSED = ink('rgba(40,44,70,0.55)')
const SHADOW = ink('rgba(12,14,40,0.28)')
const VEIL = [ink('rgba(8,10,30,0.55)'), ink('rgba(8,10,30,0)')]

/** Pixels par mètre des palets, pixels par unité de la luge, et haut de sa vue sous l'horizon (unités). */
const PUCK_PPM = 139.6
const RIG_PPU = 2.08
const RIG_TOP = 120
const PUCK_R = 0.8
const NOTE_FAR = 80
/** Couloir absent, hors de la vue. */
const OFF_ROAD = 999
const PRESS = 0.18
const CHEER = 1.5
/** Mains au repos sous les cibles, pour laisser voir le palet arriver ; un toucher les lance en avant. */
const HAND_REST = 20
const ROLL = 230

const GROUND = groundShader('uniform float4 lanes;\nuniform float size;\nuniform float3 tints[4];', `
  for (int i = 0; i < 4; i++) {
    float e = abs(x - lanes[i]) - size;
    c = mix(c, tints[i], smoothstep(w, -w, e) * 0.3);
    c = mix(c, tints[i], smoothstep(0.045 + w, 0.045 - w, abs(e)) * 0.9);
  }`)

export interface SlideArt extends WorldArt { rig: SkImage; pucks: SkImage }

/** Une image de la glisse ; mêmes tableaux que GameScene (draw.ts), avec deux couloirs. */
interface SlideScene {
  /** Position de la luge, dans l'unité de `ts`. */
  now: number
  /** Heure des effets (touchers, éclats, météo), égale à `now` quand la luge suit la musique. */
  time: number
  /** Speedrun : heure du dernier palet touché, le seul qui éclate ; null quand la luge suit la musique. */
  struck: number | null
  ts: number[]
  ls: number[]
  ms: number[]
  ds: number[]
  maxD: number
  pressed: number[]
  /** Heure du dernier palier de série : feu d'artifice. */
  cheer: number
  lanes: LaneCount
  width: number
  height: number
}

function drawCheer(canvas: SkCanvas, age: number, seed: number, w: number, horizon: number, stroke: SkPaint): void {
  'worklet'
  if (age < 0 || age > CHEER) return
  for (let k = 0; k < 3; k++) {
    const local = (age - k * 0.16) / (CHEER - 0.4)
    if (local < 0 || local > 1) continue
    const x = w * (0.2 + 0.3 * k + (pick(seed + k, 11) - 0.5) * 0.12)
    const y = horizon * (0.42 + pick(seed + k, 12) * 0.3)
    const r = 62 * (1 - (1 - local) ** 3)
    stroke.setColor([TINT[0], GOLD, TINT[3]][k])
    stroke.setStrokeWidth(2.4 * (1 - local) + 0.4)
    stroke.setAlphaf(1 - local)
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2
      const from = r * (0.45 + 0.4 * local)
      const to = r * (i % 2 ? 1 : 0.8)
      canvas.drawLine(x + Math.cos(a) * from, y + Math.sin(a) * from + local * 12, x + Math.cos(a) * to, y + Math.sin(a) * to + local * 12, stroke)
    }
  }
  stroke.setAlphaf(1)
}

export function drawSlide(canvas: SkCanvas, scene: SlideScene, art: SlideArt): void {
  'worklet'
  const { now, time, struck, ts, ls, ms, ds, maxD, pressed, cheer } = scene
  const { unit, w, h, horizon, eye } = frameOf(scene.width, scene.height)
  const low = eye / EYE
  const squash = Math.min(1, 0.45 + 0.55 * low)
  const cx = w / 2
  const s = now * SPEED
  const { fill, stroke, fx: img } = makePaints()

  canvas.save()
  canvas.scale(unit, unit)

  const turn = heading(s)
  const padY = horizon + dropAt(HIT_Z, 0.1, eye)
  const { x: laneX, half, hues, sled } = LANES[scene.lanes]
  const size = half / LANES[2].half
  const padX = laneX.map(x => cx + (x * FOCAL) / HIT_Z)
  canvas.save()
  canvas.rotate(Math.max(-1.6, Math.min(1.6, (bendAt(s, 10) / 100) * ROLL)), cx, padY)
  drawBack(canvas, art, turn, cx, horizon, w, img)
  drawCheer(canvas, time - cheer, Math.round(cheer * 10), w, horizon, stroke)

  const at = [0, 1, 2, 3].map(i => laneX[i] ?? OFF_ROAD)
  const tints = [0, 1, 2, 3].flatMap(i => { const c = TINT[hues[i] ?? 0]; return [c[0], c[1], c[2]] })
  drawGround(canvas, GROUND, art, s, cx, horizon, w, h, eye, [...at, half, ...tints])
  drawObjects(canvas, art, s, cx, horizon, w, eye, img)
  drawWeather(canvas, art, time, s, cx, horizon, eye, fill)
  canvas.restore()

  piece(canvas, art.rig, art.decor.hands.rig, cx - 195, horizon + (RIG_TOP + sled) * low, 1 / RIG_PPU, 1 / RIG_PPU, img)
  for (let lane = 0; lane < padX.length; lane++) piece(canvas, art.pucks, COMMON.pads[HUES[hues[lane]]], padX[lane], horizon + dropAt(HIT_Z, 0, eye), size / RIG_PPU, (size / RIG_PPU) * squash, img)

  const lo = lowerBound(ts, now - 0.6 - maxD)
  let end = lo
  while (end < ts.length && noteZ(ts[end], now) < NOTE_FAR) end++
  const held = [0, 0, 0, 0]
  for (let i = end - 1; i >= lo; i--) {
    const lane = ls[i]
    const side = laneX[lane]
    const mark = ms[i] ?? 0
    const hit = mark === 1 || mark === 2
    const lost = mark === 3 || mark === 4
    const z = noteZ(ts[i], now)
    if (ds[i] > 0 && now < ts[i] + ds[i]) {
      const from = hit ? HIT_Z : Math.max(2.4, z)
      const to = Math.min(NOTE_FAR, noteZ(ts[i] + ds[i], now))
      if (to > from) {
        fill.setColor(lost ? MISSED : CREAM)
        drawRibbon(canvas, from, to, side, 0.44 * size, s, cx, horizon, eye, fill)
        fill.setColor(lost ? MISSED : TINT[hues[lane]])
        drawRibbon(canvas, from, to, side, 0.36 * size, s, cx, horizon, eye, fill)
      }
      if (hit) held[lane] = 1
    }
    if (hit || mark === 4 || z < 2.2) continue
    const ppm = FOCAL / z
    const bend = bendAt(s, z)
    const x = cx + (side + bend) * ppm
    const y = horizon + dropAt(z, 0.12, eye)
    if (i > 0 && ts[i - 1] === ts[i] && !lost && !ms[i - 1]) {
      fill.setColor(CREAM)
      canvas.drawRect(Skia.XYWHRect(cx + (bend + Math.min(side, laneX[ls[i - 1]])) * ppm, y - 0.07 * ppm, Math.abs(side - laneX[ls[i - 1]]) * ppm, 0.14 * ppm), fill)
    }
    const r = PUCK_R * size * ppm
    fill.setColor(SHADOW)
    canvas.drawOval(Skia.XYWHRect(x - r * 1.08, y - 0.1 * ppm, r * 2.16, r * 0.95), fill)
    const k = r / PUCK_PPM
    img.setAlphaf(mark === 3 ? 0.35 : Math.min(1, (NOTE_FAR - z) / 14))
    piece(canvas, art.pucks, COMMON.pucks[HUES[hues[lane]]], x, y, k, k * squash * (0.6 + 0.4 * Math.min(1.2, (EYE / z) * 2.8)), img)
  }
  img.setAlphaf(1)

  for (let i = lo; i < end; i++) {
    if ((ms[i] !== 1 && ms[i] !== 2) || (struck !== null && ms[i + 1])) continue
    const lane = ls[i]
    // Un toucher en avance éclate à l'heure du doigt, pas à celle de la note.
    const age = time - (struck ?? Math.min(ts[i], pressed[lane] >= ts[i] - 0.2 ? pressed[lane] : ts[i]))
    if (age >= 0 && age < BURST) drawBurst(canvas, padX[lane], padY, TINT[hues[lane]], age, ms[i] === 1, i, fill, stroke)
  }
  for (let lane = 0; lane < padX.length; lane++) {
    if (held[lane]) {
      const beat = (time * 3) % 1
      drawBurst(canvas, padX[lane], padY, TINT[hues[lane]], beat * BURST, false, Math.floor(time * 3) + lane, fill, stroke)
    }
    const age = time - pressed[lane]
    const push = held[lane] ? 1 : age >= 0 && age < PRESS ? 1 - (age / PRESS) ** 2 : 0
    const k = size / RIG_PPU
    piece(canvas, art.rig, art.decor.hands[HUES[hues[lane]]], padX[lane], padY + HAND_REST - 26 * push + 1.6 * Math.sin(time * 2.4 + lane * 2), k, k, img)
  }

  const veilH = Math.min(190, h * 0.35)
  const veil = Skia.Paint()
  veil.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(0, veilH), VEIL, null, TileMode.Clamp))
  canvas.drawRect(Skia.XYWHRect(0, 0, w, veilH), veil)
  canvas.restore()
}
