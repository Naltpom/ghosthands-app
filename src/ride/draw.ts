import { BlendMode, Skia, TileMode, type SkCanvas, type SkFont, type SkImage } from '@shopify/react-native-skia'
import { makePaints } from '../game/draw'
import { heading } from '../game/slide/track'
import { drawBack, drawGround, drawObjects, drawWeather, groundShader, ink, WHITE, type WorldArt } from '../game/slide/world'
import type { InstrumentKey } from '../instruments'
import { lowerBound } from '../instruments/common/time'
import { ROADS } from './art'
import { drawDrums } from './drums'
import { DRUM_LANES } from './model'
import { drawPianoRide, pianoWindow } from './piano'
import { band, layer, NOTE_FAR, zOf, type Brush, type RideArt, type RideScene } from './scene'
import { SHEETS } from './sheets'
import { drawStringRide } from './strings'
import { HALF, HALF_KEYS, pace, RIDE_EYE, rideFrame } from './view'

const MAX_LANES = 7
const VEIL = [ink('rgba(8,10,30,0.45)'), ink('rgba(8,10,30,0)')]

/** Piste : bord clair, puis un couloir teinté par élément ou corde ; au piano, un trait à chaque do et chaque fa. */
const GROUND = groundShader(RIDE_EYE, `uniform float3 floorColor;\nuniform float3 edge;\nuniform float lanes;\nuniform float2 keys;\nuniform float3 tints[${MAX_LANES}];`, `
  const float H = ${HALF.toFixed(3)};
  float3 deck = floorColor;
  if (lanes > 0.0) {
    float at = (x / H + 1.0) * 0.5 * lanes;
    for (int i = 0; i < ${MAX_LANES}; i++) {
      float inside = step(float(i), at) * step(at, float(i) + 1.0) * step(float(i) + 0.5, lanes);
      float side = min(at - float(i), float(i) + 1.0 - at) * 2.0 * H / lanes;
      deck = mix(deck, tints[i], inside * (0.13 + 0.62 * smoothstep(0.035 + w, 0.035 - w * 0.5, side)));
    }
  } else {
    float key = keys.x + (x / ${HALF_KEYS.toFixed(3)} + 1.0) * 0.5 * (keys.y - keys.x);
    float near = min(abs(mod(key + 3.5, 7.0) - 3.5), abs(mod(key + 0.5, 7.0) - 3.5)) * 2.0 * H / (keys.y - keys.x);
    deck = mix(deck, float3(0.56, 0.72, 1.0), 0.4 * smoothstep(0.015 + w, 0.015 - w * 0.5, near));
  }
  c = mix(c, c * 0.45, smoothstep(H + 0.75, H + 0.2, d) * 0.6);
  c = mix(c, edge, smoothstep(H + 0.2 + w, H + 0.2 - w, d));
  c = mix(c, deck, smoothstep(H + w, H - w, d));`)

export function rideArt(world: WorldArt, sheet: SkImage): RideArt {
  const road = ROADS[world.decor.key]
  return { world, sheet, ground: ink(road.ground), edge: ink(road.edge), wood: Skia.ColorFilter.MakeBlend(Skia.Color(road.wood), BlendMode.Modulate) }
}

export function drawRide(canvas: SkCanvas, instrument: InstrumentKey, scene: RideScene, art: RideArt, font: SkFont): void {
  'worklet'
  const { now, beats } = scene
  const { unit, w, h, horizon } = rideFrame(scene.width, scene.height)
  const { fill, stroke, fx: img } = makePaints()
  const speed = pace(scene.viewRate)
  const b: Brush = { canvas, art, cx: w / 2, horizon, s: now * speed, speed, slow: Math.max(scene.viewRate, 0.3), fill, stroke, img, font }
  const { colors } = scene
  const piano = instrument === 'piano'
  const drums = instrument === 'batterie'
  const lanes = drums ? DRUM_LANES : colors.length

  canvas.save()
  canvas.scale(unit, unit)
  drawBack(canvas, art.world, heading(b.s), b.cx, horizon, w, img)
  const [lo, hi] = piano ? pianoWindow(scene) : [0, 1]
  const tints: number[] = []
  for (let i = 0; i < MAX_LANES; i++) {
    const c = colors[drums ? i : Math.max(0, colors.length - 1 - i)]
    tints.push(c[0], c[1], c[2])
  }
  drawGround(canvas, GROUND, art.world, b.s, b.cx, horizon, w, h,
    [art.ground[0], art.ground[1], art.ground[2], art.edge[0], art.edge[1], art.edge[2], piano ? 0 : lanes, lo, hi, ...tints])
  drawObjects(canvas, art.world, b.s, b.cx, horizon, w, RIDE_EYE, img)
  drawWeather(canvas, art.world, now / b.slow, b.s, b.cx, horizon, RIDE_EYE, fill)

  for (let i = lowerBound(beats, now); i < beats.length; i++) {
    const z = zOf(b, beats[i], now)
    if (z > NOTE_FAR) break
    const bar = i % scene.beatsPerBar === 0
    band(b, HALF, z - (bar ? 0.06 : 0.03), z + (bar ? 0.06 : 0.03), 0, WHITE, (bar ? 0.55 : 0.2) * Math.min(1, (NOTE_FAR - z) / 20))
  }
  img.setColorFilter(art.wood)
  layer(b, SHEETS[instrument].pont)
  img.setColorFilter(null)
  if (piano) layer(b, SHEETS.piano.cadre)

  if (piano) drawPianoRide(b, scene)
  else if (drums) drawDrums(b, scene)
  else drawStringRide(b, scene, instrument === 'guitare')

  const veil = Skia.Paint()
  veil.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(0, horizon * 0.7), VEIL, null, TileMode.Clamp))
  canvas.drawRect(Skia.XYWHRect(0, 0, w, horizon * 0.7), veil)
  canvas.restore()
}
