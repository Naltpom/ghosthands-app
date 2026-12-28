import { BlendMode, FilterMode, MipmapMode, Skia, TileMode, VertexMode, type SkCanvas, type SkColor, type SkColorFilter, type SkImage, type SkPaint, type SkShader } from '@shopify/react-native-skia'
import { lowerBound } from '../../instruments/common/time'
import { makePaints } from '../draw'
import { COMMON, HUES, type Decor, type ObjectKey, type Piece } from './decors'
import { bendAt, BENDS, dropAt, EYE, FAR, FOCAL, frameOf, heading, HIT_Z, LANES, noteZ, pick, SPEED, VALLEY, type LaneCount } from './track'

/** Couleur lue une fois : lire le texte à chaque image, pour chaque flocon, coûterait des milliers d'objets par seconde. */
const ink = (css: string) => Array.from(Skia.Color(css)) as unknown as SkColor
const TINT = [ink('#F2742B'), ink('#F7C52E'), ink('#8B5CF6'), ink('#1FC8A9')]
const GOLD = ink('#FFE27A')
const WHITE = ink('#FFFFFF')
const CREAM = ink('#FFF8EE')
const MISSED = ink('rgba(40,44,70,0.55)')
const SHADOW = ink('rgba(12,14,40,0.28)')
const VEIL = [ink('rgba(8,10,30,0.55)'), ink('rgba(8,10,30,0)')]

/** Échelles des planches : pixels par mètre des objets et des palets, pixels par unité de la luge et du fond. */
const OBJECT_PPM = 58.88
const PUCK_PPM = 139.6
const RIG_PPU = 2.08
const BACK_PPU = 2.4
/** Haut de la vue de la luge sous l'horizon, et taille du fond peint (unités). */
const RIG_TOP = 120
const BACK_W = 610
const BACK_H = 350
const BACK_HORIZON = 330
const BACK_SHIFT = 0.55

const SLOT = 4.4
const GATE_EVERY = 84
const PUCK_R = 0.8
const NOTE_FAR = 80
/** Couloir absent, hors de la vue. */
const OFF_ROAD = 999
const BURST = 0.45
const PRESS = 0.18
const CHEER = 1.5
/** Mains au repos sous les cibles, pour laisser voir le palet arriver ; un toucher les lance en avant. */
const HAND_REST = 20
const WEATHER_DEPTH = 26
const ROLL = 230
const FOG_STEPS = 6
const FOG_MAX = 0.82

/**
 * Sol dessiné par pixel : on retrouve la distance de chaque ligne de l'écran, puis la texture, les couloirs et la brume.
 * Aucun maillage à recalculer à chaque image, et une perspective exacte.
 */
const GROUND = Skia.RuntimeEffect.Make(`
uniform shader road;
uniform float2 origin;
uniform float2 sines;
uniform float2 cosines;
uniform float along;
uniform float3 fog;
uniform float4 lanes;
uniform float size;
uniform float3 tints[4];
const float F = ${FOCAL.toFixed(1)};
const float EYE = ${EYE.toFixed(3)};
const float K = ${VALLEY.toFixed(6)};
half4 main(float2 p) {
  float q = (p.y - origin.y) / F;
  float z = 2.0 * EYE / (q + sqrt(q * q + 4.0 * K * EYE));
  if (z > 140.0) return half4(0.0);
  float2 a = z / float2(${BENDS[1].toFixed(1)}, ${BENDS[3].toFixed(1)});
  float bend = dot(float2(${BENDS[0].toFixed(1)}, ${BENDS[2].toFixed(1)}), sines * cos(a) + cosines * sin(a) - sines - cosines * a);
  float x = (p.x - origin.x) * z / F - bend;
  float d = abs(x);
  float u = d < 3.6 ? 0.26 * d / 3.6 : d < 8.0 ? 0.26 + 0.14 * (d - 3.6) / 4.4 : 0.4 + 0.1 * (22.0 - abs(mod(d - 8.0, 44.0) - 22.0)) / 22.0;
  float3 c = road.eval(float2(0.5 + (x < 0.0 ? -u : u), (along + z) / 24.0) * 1024.0).rgb;
  float w = z / F * 1.3;
  for (int i = 0; i < 4; i++) {
    float e = abs(x - lanes[i]) - size;
    c = mix(c, tints[i], smoothstep(w, -w, e) * 0.3);
    c = mix(c, tints[i], smoothstep(0.045 + w, 0.045 - w, abs(e)) * 0.9);
  }
  c = mix(c, fog, smoothstep(14.0, 95.0, z) * 0.88);
  float alpha = 1.0 - smoothstep(95.0, 135.0, z);
  return half4(half3(c * alpha), half(alpha));
}`)

export interface SlideArt {
  decor: Decor
  objects: SkImage
  rig: SkImage
  back: SkImage
  pucks: SkImage
  road: SkShader
  fog: SkColor
  weather: SkColor[]
  /** Voile de brume des objets, du plus proche au plus lointain. */
  fogs: SkColorFilter[]
}

export function slideArt(decor: Decor, objects: SkImage, rig: SkImage, back: SkImage, road: SkImage, pucks: SkImage): SlideArt {
  const [r, g, b] = Skia.Color(decor.fog)
  return {
    decor, objects, rig, back, pucks, fog: ink(decor.fog), weather: decor.weather.colors.map(ink),
    road: road.makeShaderOptions(TileMode.Clamp, TileMode.Repeat, FilterMode.Linear, MipmapMode.Linear),
    fogs: Array.from({ length: FOG_STEPS }, (_, i) =>
      Skia.ColorFilter.MakeBlend(Float32Array.of(r, g, b, FOG_MAX * (i / (FOG_STEPS - 1)) ** 1.4), BlendMode.SrcATop)),
  }
}

/** Une image de la glissade ; mêmes tableaux que GameScene (draw.ts), avec deux couloirs. */
interface SlideScene {
  now: number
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

function piece(canvas: SkCanvas, img: SkImage, p: Piece, x: number, y: number, sx: number, sy: number, paint: SkPaint): void {
  'worklet'
  canvas.drawImageRectOptions(img, { x: p[0], y: p[1], width: p[2], height: p[3] },
    { x: x - p[4] * sx, y: y - p[5] * sy, width: p[2] * sx, height: p[3] * sy },
    FilterMode.Linear, sx < 0.7 ? MipmapMode.Linear : MipmapMode.None, paint)
}

function drawObjects(canvas: SkCanvas, art: SlideArt, s: number, cx: number, horizon: number, w: number, paint: SkPaint): void {
  'worklet'
  const { decor, objects, fogs } = art
  const last = Math.floor((s + FAR) / SLOT)
  for (let i = last; i * SLOT > s + 3; i--) {
    const z = i * SLOT - s
    const bend = bendAt(s, z)
    const ppm = FOCAL / z
    const y = horizon + dropAt(z, 0)
    const fog = Math.min(FOG_STEPS - 1, Math.floor((z / FAR) * FOG_STEPS))
    paint.setColorFilter(fogs[fog])
    paint.setAlphaf(Math.min(1, (FAR - z) / 12))
    if (i % Math.round(GATE_EVERY / SLOT) === 0) {
      const k = ppm / OBJECT_PPM
      if (z > 4) piece(canvas, objects, decor.pieces.gate, cx + bend * ppm, y, k, k, paint)
      continue
    }
    for (let side = 0; side < 2; side++) {
      const n = i * 2 + side
      if (pick(n, 1) > 0.8) continue
      const p = decor.pieces[decor.scatter[Math.floor(pick(n, 2) * decor.scatter.length)] as ObjectKey]
      const size = 0.85 + pick(n, 3) * 0.4
      const half = (p[2] / OBJECT_PPM / 2) * size
      const off = 4.3 + half + pick(n, 4) ** 2 * 15
      const x = cx + (bend + (side ? off : -off)) * ppm
      if (x + half * ppm * 1.4 < 0 || x - half * ppm * 1.4 > w) continue
      const k = (ppm * size) / OBJECT_PPM
      piece(canvas, objects, p, x, y, k, k, paint)
    }
  }
  paint.setColorFilter(null)
  paint.setAlphaf(1)
}

function drawWeather(canvas: SkCanvas, { decor: { weather }, weather: colors }: SlideArt, now: number, s: number, cx: number, horizon: number, fill: SkPaint): void {
  'worklet'
  for (let i = 0; i < weather.count; i++) {
    const run = pick(i, 5) * WEATHER_DEPTH - s
    const z = run - Math.floor(run / WEATHER_DEPTH) * WEATHER_DEPTH + 1.2
    const tall = 7
    const climb = pick(i, 6) * tall - weather.fall * now
    const h = climb - Math.floor(climb / tall) * tall
    const x = (pick(i, 7) - 0.5) * z * 1.3 + weather.sway * Math.sin(now * 1.3 + i)
    const ppm = FOCAL / z
    const r = Math.min(5, Math.max(0.7, weather.size * ppm * (0.6 + pick(i, 8) * 0.8)))
    fill.setColor(colors[i % colors.length])
    fill.setAlphaf(Math.min(1, (WEATHER_DEPTH + 1.2 - z) / 6) * 0.85)
    const px = cx + x * ppm
    const py = horizon + dropAt(z, h)
    if (!weather.flat) { canvas.drawCircle(px, py, r, fill); continue }
    canvas.save()
    canvas.rotate(now * 90 + i * 40, px, py)
    const thin = r * (0.35 + 0.65 * Math.abs(Math.sin(now * 3 + i)))
    canvas.drawOval(Skia.XYWHRect(px - r, py - thin, r * 2, thin * 2), fill)
    canvas.restore()
  }
  fill.setAlphaf(1)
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

/** Ruban d'une note tenue, posé sur la piste entre deux distances. */
function drawRibbon(canvas: SkCanvas, from: number, to: number, side: number, half: number, s: number, cx: number, horizon: number, fill: SkPaint): void {
  'worklet'
  const steps = 10
  const points = []
  for (let i = 0; i <= steps; i++) {
    const z = from * (to / from) ** (i / steps)
    const ppm = FOCAL / z
    const x = cx + (side + bendAt(s, z)) * ppm
    const y = horizon + dropAt(z, 0.12)
    points.push({ x: x - half * ppm, y }, { x: x + half * ppm, y })
  }
  canvas.drawVertices(Skia.MakeVertices(VertexMode.TriangleStrip, points), BlendMode.SrcOver, fill)
}

function drawBurst(canvas: SkCanvas, x: number, y: number, color: SkColor, age: number, perfect: boolean, seed: number, fill: SkPaint, stroke: SkPaint): void {
  'worklet'
  const f = age / BURST
  const out = 1 - (1 - f) ** 2
  fill.setColor(perfect ? WHITE : color)
  fill.setAlphaf(0.75 * (1 - f) ** 2)
  canvas.drawOval(Skia.XYWHRect(x - 46, y - 26, 92, 52), fill)
  stroke.setColor(perfect ? WHITE : color)
  stroke.setAlphaf(1 - f)
  stroke.setStrokeWidth(perfect ? 5 * (1 - f) + 1 : 3 * (1 - f) + 1)
  const r = 50 + 32 * out
  canvas.drawOval(Skia.XYWHRect(x - r, y - r * 0.56, r * 2, r * 1.12), stroke)
  for (let i = 0; i < 12; i++) {
    const a = pick(seed * 13 + i, 21) * Math.PI * 2
    const v = 35 + pick(seed * 13 + i, 22) * 55
    fill.setColor(i % 3 === 0 ? CREAM : color)
    fill.setAlphaf(1 - f)
    canvas.drawCircle(x + Math.cos(a) * v * out * 1.1, y + Math.sin(a) * v * 0.4 * out - 65 * f * (1 - f) * (0.5 + pick(i, 23)), 3.2 * (1 - f) + 0.6, fill)
  }
  fill.setAlphaf(1)
  stroke.setAlphaf(1)
}

export function drawSlide(canvas: SkCanvas, scene: SlideScene, art: SlideArt): void {
  'worklet'
  const { now, ts, ls, ms, ds, maxD, pressed, cheer } = scene
  const { unit, w, h, horizon } = frameOf(scene.width, scene.height)
  const cx = w / 2
  const s = now * SPEED
  const { fill, stroke, fx: img } = makePaints()

  canvas.save()
  canvas.scale(unit, unit)

  const turn = heading(s)
  const padY = horizon + dropAt(HIT_Z, 0.1)
  const { x: laneX, half, hues, sled } = LANES[scene.lanes]
  const size = half / LANES[2].half
  const padX = laneX.map(x => cx + (x * FOCAL) / HIT_Z)
  canvas.save()
  canvas.rotate(Math.max(-1.6, Math.min(1.6, (bendAt(s, 10) / 100) * ROLL)), cx, padY)
  const cover = Math.max((w + 200) / BACK_W, (horizon + 16) / BACK_HORIZON)
  const bw = BACK_W * cover
  const slide = Math.max(0, bw - w) / 2 - 8
  canvas.drawImageRectOptions(art.back, Skia.XYWHRect(0, 0, BACK_W * BACK_PPU, BACK_H * BACK_PPU),
    Skia.XYWHRect(cx - bw / 2 - Math.max(-slide, Math.min(slide, turn * FOCAL * BACK_SHIFT)), horizon - BACK_HORIZON * cover, bw, BACK_H * cover),
    FilterMode.Linear, MipmapMode.None, img)
  drawCheer(canvas, now - cheer, Math.round(cheer * 10), w, horizon, stroke)

  if (GROUND) {
    const [p1, p2] = [s / BENDS[1], s / BENDS[3]]
    const f = art.fog
    const at = [0, 1, 2, 3].map(i => laneX[i] ?? OFF_ROAD)
    const tints = [0, 1, 2, 3].flatMap(i => { const c = TINT[hues[i] ?? 0]; return [c[0], c[1], c[2]] })
    const ground = Skia.Paint()
    ground.setShader(GROUND.makeShaderWithChildren(
      [cx, horizon, Math.sin(p1), Math.sin(p2), Math.cos(p1), Math.cos(p2), ((s % 24) + 24) % 24,
        f[0], f[1], f[2], ...at, half, ...tints],
      [art.road]))
    canvas.drawRect(Skia.XYWHRect(-30, horizon - 12, w + 60, h - horizon + 40), ground)
  }
  drawObjects(canvas, art, s, cx, horizon, w, img)
  drawWeather(canvas, art, now, s, cx, horizon, fill)
  canvas.restore()

  piece(canvas, art.rig, art.decor.hands.rig, cx - 195, horizon + RIG_TOP + sled, 1 / RIG_PPU, 1 / RIG_PPU, img)
  for (let lane = 0; lane < padX.length; lane++) piece(canvas, art.pucks, COMMON.pads[HUES[hues[lane]]], padX[lane], horizon + dropAt(HIT_Z, 0), size / RIG_PPU, size / RIG_PPU, img)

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
        drawRibbon(canvas, from, to, side, 0.44 * size, s, cx, horizon, fill)
        fill.setColor(lost ? MISSED : TINT[hues[lane]])
        drawRibbon(canvas, from, to, side, 0.36 * size, s, cx, horizon, fill)
      }
      if (hit) held[lane] = 1
    }
    if (hit || mark === 4 || z < 2.2) continue
    const ppm = FOCAL / z
    const bend = bendAt(s, z)
    const x = cx + (side + bend) * ppm
    const y = horizon + dropAt(z, 0.12)
    if (i > 0 && ts[i - 1] === ts[i] && !lost && !ms[i - 1]) {
      fill.setColor(CREAM)
      canvas.drawRect(Skia.XYWHRect(cx + (bend + Math.min(side, laneX[ls[i - 1]])) * ppm, y - 0.07 * ppm, Math.abs(side - laneX[ls[i - 1]]) * ppm, 0.14 * ppm), fill)
    }
    const r = PUCK_R * size * ppm
    fill.setColor(SHADOW)
    canvas.drawOval(Skia.XYWHRect(x - r * 1.08, y - 0.1 * ppm, r * 2.16, r * 0.95), fill)
    const k = r / PUCK_PPM
    img.setAlphaf(mark === 3 ? 0.35 : Math.min(1, (NOTE_FAR - z) / 14))
    piece(canvas, art.pucks, COMMON.pucks[HUES[hues[lane]]], x, y, k, k * (0.6 + 0.4 * Math.min(1.2, (EYE / z) * 2.8)), img)
  }
  img.setAlphaf(1)

  for (let i = lo; i < end; i++) {
    if (ms[i] !== 1 && ms[i] !== 2) continue
    const lane = ls[i]
    // Un toucher en avance éclate à l'heure du doigt, pas à celle de la note.
    const age = now - Math.min(ts[i], pressed[lane] >= ts[i] - 0.2 ? pressed[lane] : ts[i])
    if (age >= 0 && age < BURST) drawBurst(canvas, padX[lane], padY, TINT[hues[lane]], age, ms[i] === 1, i, fill, stroke)
  }
  for (let lane = 0; lane < padX.length; lane++) {
    if (held[lane]) {
      const beat = (now * 3) % 1
      drawBurst(canvas, padX[lane], padY, TINT[hues[lane]], beat * BURST, false, Math.floor(now * 3) + lane, fill, stroke)
    }
    const age = now - pressed[lane]
    const push = held[lane] ? 1 : age >= 0 && age < PRESS ? 1 - (age / PRESS) ** 2 : 0
    const k = size / RIG_PPU
    piece(canvas, art.rig, art.decor.hands[HUES[hues[lane]]], padX[lane], padY + HAND_REST - 26 * push + 1.6 * Math.sin(now * 2.4 + lane * 2), k, k, img)
  }

  const veil = Skia.Paint()
  veil.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(0, 190), VEIL, null, TileMode.Clamp))
  canvas.drawRect(Skia.XYWHRect(0, 0, w, 190), veil)
  canvas.restore()
}
