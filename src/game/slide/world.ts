import { BlendMode, FilterMode, MipmapMode, Skia, TileMode, VertexMode, type SkCanvas, type SkColor, type SkColorFilter, type SkImage, type SkPaint, type SkRuntimeEffect, type SkShader } from '@shopify/react-native-skia'
import type { Decor, ObjectKey, Piece } from './decors'
import { bendAt, BENDS, dropAt, FAR, FOCAL, pick, VALLEY } from './track'

/** Le monde d'un décor (fond, sol, objets, météo) et ce qui se pose sur sa piste, vus par un œil à `eye` mètres du sol :
 * partagés par la glissade et la vue parcours de l'entraînement. */

/** Couleur lue une fois : lire le texte à chaque image, pour chaque flocon, coûterait des milliers d'objets par seconde. */
export const ink = (css: string) => Array.from(Skia.Color(css)) as unknown as SkColor
export const WHITE = ink('#FFFFFF')
export const CREAM = ink('#FFF8EE')

/** Pixels par mètre de la planche des objets, pixels par unité du fond peint, puis taille du fond (unités). */
const OBJECT_PPM = 58.88
const BACK_PPU = 2.4
const BACK_W = 610
const BACK_H = 350
const BACK_HORIZON = 330
const BACK_SHIFT = 0.55

const SLOT = 4.4
const GATE_EVERY = 84
export const BURST = 0.45
const WEATHER_DEPTH = 26
const FOG_STEPS = 6
const FOG_MAX = 0.82

/**
 * Sol dessiné par pixel : on retrouve la distance de chaque ligne de l'écran, puis la texture, la piste et la brume.
 * Aucun maillage à recalculer à chaque image, et une perspective exacte. `lanes` dessine la piste : `x` écart à l'axe et
 * `d` sa valeur absolue (m), `w` un pixel et demi (m), `c` la couleur à changer.
 */
export function groundShader(eye: number, uniforms: string, lanes: string): SkRuntimeEffect | null {
  return Skia.RuntimeEffect.Make(`
uniform shader road;
uniform float2 origin;
uniform float2 sines;
uniform float2 cosines;
uniform float along;
uniform float3 fog;
${uniforms}
const float F = ${FOCAL.toFixed(1)};
const float EYE = ${eye.toFixed(3)};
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
  ${lanes}
  c = mix(c, fog, smoothstep(14.0, 95.0, z) * 0.88);
  float alpha = 1.0 - smoothstep(95.0, 135.0, z);
  return half4(half3(c * alpha), half(alpha));
}`)
}

export interface WorldArt {
  decor: Decor
  objects: SkImage
  back: SkImage
  road: SkShader
  fog: SkColor
  weather: SkColor[]
  /** Voile de brume des objets, du plus proche au plus lointain. */
  fogs: SkColorFilter[]
}

export function worldArt(decor: Decor, objects: SkImage, back: SkImage, road: SkImage): WorldArt {
  const [r, g, b] = Skia.Color(decor.fog)
  return {
    decor, objects, back, fog: ink(decor.fog), weather: decor.weather.colors.map(ink),
    road: road.makeShaderOptions(TileMode.Clamp, TileMode.Repeat, FilterMode.Linear, MipmapMode.Linear),
    fogs: Array.from({ length: FOG_STEPS }, (_, i) =>
      Skia.ColorFilter.MakeBlend(Float32Array.of(r, g, b, FOG_MAX * (i / (FOG_STEPS - 1)) ** 1.4), BlendMode.SrcATop)),
  }
}

export function piece(canvas: SkCanvas, img: SkImage, p: Piece, x: number, y: number, sx: number, sy: number, paint: SkPaint): void {
  'worklet'
  canvas.drawImageRectOptions(img, { x: p[0], y: p[1], width: p[2], height: p[3] },
    { x: x - p[4] * sx, y: y - p[5] * sy, width: p[2] * sx, height: p[3] * sy },
    FilterMode.Linear, sx < 0.7 ? MipmapMode.Linear : MipmapMode.None, paint)
}

/** Fond peint, qui glisse à l'opposé du virage. */
export function drawBack(canvas: SkCanvas, art: WorldArt, turn: number, cx: number, horizon: number, w: number, paint: SkPaint): void {
  'worklet'
  const cover = Math.max((w + 200) / BACK_W, (horizon + 16) / BACK_HORIZON)
  const bw = BACK_W * cover
  const slide = Math.max(0, bw - w) / 2 - 8
  canvas.drawImageRectOptions(art.back, Skia.XYWHRect(0, 0, BACK_W * BACK_PPU, BACK_H * BACK_PPU),
    Skia.XYWHRect(cx - bw / 2 - Math.max(-slide, Math.min(slide, turn * FOCAL * BACK_SHIFT)), horizon - BACK_HORIZON * cover, bw, BACK_H * cover),
    FilterMode.Linear, MipmapMode.None, paint)
}

/** `lanes` : valeurs des uniforms propres à la piste, dans l'ordre de leur déclaration. */
export function drawGround(canvas: SkCanvas, ground: SkRuntimeEffect | null, art: WorldArt, s: number, cx: number, horizon: number, w: number, h: number, lanes: number[]): void {
  'worklet'
  if (!ground) return
  const [p1, p2] = [s / BENDS[1], s / BENDS[3]]
  const f = art.fog
  const paint = Skia.Paint()
  paint.setShader(ground.makeShaderWithChildren(
    [cx, horizon, Math.sin(p1), Math.sin(p2), Math.cos(p1), Math.cos(p2), ((s % 24) + 24) % 24, f[0], f[1], f[2], ...lanes], [art.road]))
  canvas.drawRect(Skia.XYWHRect(-30, horizon - 12, w + 60, h - horizon + 40), paint)
}

export function drawObjects(canvas: SkCanvas, art: WorldArt, s: number, cx: number, horizon: number, w: number, eye: number, paint: SkPaint): void {
  'worklet'
  const { decor, objects, fogs } = art
  const last = Math.floor((s + FAR) / SLOT)
  for (let i = last; i * SLOT > s + 3; i--) {
    const z = i * SLOT - s
    const bend = bendAt(s, z)
    const ppm = FOCAL / z
    const y = horizon + dropAt(z, 0, eye)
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

export function drawWeather(canvas: SkCanvas, { decor: { weather }, weather: colors }: WorldArt, now: number, s: number, cx: number, horizon: number, eye: number, fill: SkPaint): void {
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
    const py = horizon + dropAt(z, h, eye)
    if (!weather.flat) { canvas.drawCircle(px, py, r, fill); continue }
    canvas.save()
    canvas.rotate(now * 90 + i * 40, px, py)
    const thin = r * (0.35 + 0.65 * Math.abs(Math.sin(now * 3 + i)))
    canvas.drawOval(Skia.XYWHRect(px - r, py - thin, r * 2, thin * 2), fill)
    canvas.restore()
  }
  fill.setAlphaf(1)
}

/** Ruban d'une note tenue, posé sur la piste entre deux distances. */
export function drawRibbon(canvas: SkCanvas, from: number, to: number, side: number, half: number, s: number, cx: number, horizon: number, eye: number, fill: SkPaint): void {
  'worklet'
  const steps = Math.max(1, Math.min(10, Math.ceil((to - from) / 1.4)))
  const points = []
  for (let i = 0; i <= steps; i++) {
    const z = from * (to / from) ** (i / steps)
    const ppm = FOCAL / z
    const x = cx + (side + bendAt(s, z)) * ppm
    const y = horizon + dropAt(z, 0.12, eye)
    points.push({ x: x - half * ppm, y }, { x: x + half * ppm, y })
  }
  canvas.drawVertices(Skia.MakeVertices(VertexMode.TriangleStrip, points), BlendMode.SrcOver, fill)
}

export function drawBurst(canvas: SkCanvas, x: number, y: number, color: SkColor, age: number, perfect: boolean, seed: number, fill: SkPaint, stroke: SkPaint): void {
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
