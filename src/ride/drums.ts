import { FOCAL } from '../game/slide/track'
import { BURST, ink } from '../game/slide/world'
import { lowerBound } from '../instruments/common/time'
import { DRUM_LANES, KICK } from './model'
import { band, burst, FADED, fadeIn, flash, label, layer, NOTE_FAR, place, quad, RIM, roadX, roadY, shadowOval, tinted, zOf, type Brush, type RideScene } from './scene'
import { SHEETS } from './sheets'
import { HALF, HIT_Z, laneX, SCALE, spot } from './view'

const B = SHEETS.batterie
const TOPS = [B.top0, B.top1, B.top2, B.top3, B.top4, B.top5, B.top6]
/** Où frapper chaque élément (repère de l'instrument), et son calque ; du fond vers l'élève. */
const KIT = [
  { lane: 1, layer: B.crash, at: [-1.6, 0.93, 3.53] },
  { lane: 3, layer: B.tom1, shell: B.tom1Shell, at: [-0.55, 1.07, 3.2] },
  { lane: 4, layer: B.tom2, shell: B.tom2Shell, at: [0.55, 1.07, 3.2] },
  { lane: 6, layer: B.ride, at: [1.73, 0.96, 3.83] },
  { lane: KICK, layer: B.kick, shell: B.kickShell, at: [0, 0.8, 4.3] },
  { lane: 0, layer: B.hihat, at: [-2.2, 1.03, 4.73] },
  { lane: 2, layer: B.snare, shell: B.snareShell, at: [-1.15, 1.07, 4.67] },
  { lane: 5, layer: B.floor, shell: B.floorShell, at: [1.25, 1.05, 4.67] },
]
const TARGETS = [0, 1, 2, 3, 4, 5, 6].map(lane => KIT.find(k => k.lane === lane)!.at)
/** Appui de chaque main, longueur et inclinaison de la baguette. */
const GRIPS = [[-0.55, 6.6], [0.35, 6.6]]
const STICK = 1.9
const TILT = 0.32
const WOOD = ink('#B58A55')
const SHEEN = ink('#D3A972')
const TIP = ink('#E6DAC4')
const PUCK_R = 0.42 * SCALE
const KICK_DEPTH = 0.3

const ease = (x: number) => {
  'worklet'
  const k = Math.min(1, Math.max(0, x))
  return k * k * (3 - 2 * k)
}

/** Baguettes : elles visent le prochain fût, se lèvent entre deux coups et tombent à l'heure de la note. */
function drawStick(b: Brush, s: RideScene, hand: number): void {
  'worklet'
  const { ts, lanes } = s.sticks[hand]
  if (!ts.length) return
  const { canvas, fill, slow } = b
  const next = lowerBound(ts, s.now + 1e-4)
  const from = TARGETS[lanes[Math.max(0, next - 1)]]
  const to = TARGETS[lanes[Math.min(ts.length - 1, next)]]
  const since = next > 0 ? (s.now - ts[next - 1]) / slow : 9
  const until = next < ts.length ? (ts[next] - s.now) / slow : 9
  const gap = since + until
  const move = Math.min(gap * 0.8, 0.4)
  const f = ease((move - until) / (move * 0.82))
  const t = [0, 1, 2].map(i => from[i] + (to[i] - from[i]) * f)
  if (from !== to) t[1] += Math.sin(Math.PI * f) * 0.45
  const lift = Math.min(ease(since / Math.min(0.16, gap * 0.45)), Math.sin(Math.min(1, until / Math.min(0.13, gap * 0.45)) * Math.PI / 2)) * Math.min(1, 0.3 + gap * 1.5)
  const [gx, gz] = GRIPS[hand]
  const far = Math.hypot(gx - t[0], gz - t[2]) || 1
  const [dx, dz] = [(gx - t[0]) / far, (gz - t[2]) / far]
  const angle = lift * 0.85 - TILT
  const grip = [t[0] + dx * STICK * Math.cos(TILT), t[1] + STICK * Math.sin(TILT) + lift * 0.12, t[2] + dz * STICK * Math.cos(TILT)]
  const point = (k: number) => {
    const l = STICK * k
    return place(b, spot(grip[0] - dx * l * Math.cos(angle), grip[1] + l * Math.sin(angle), grip[2] - dz * l * Math.cos(angle)))
  }
  const [a, e] = [point(0), point(1)]
  const long = Math.hypot(e.x - a.x, e.y - a.y) || 1
  const [nx, ny] = [(a.y - e.y) / long, (e.x - a.x) / long]
  const [wa, we] = [0.062 * a.k, 0.036 * e.k]
  fill.setColor(WOOD)
  canvas.drawPath(quad([a.x - nx * wa, a.y - ny * wa, e.x - nx * we, e.y - ny * we, e.x + nx * we, e.y + ny * we, a.x + nx * wa, a.y + ny * wa]), fill)
  fill.setColor(SHEEN)
  canvas.drawPath(quad([a.x - nx * wa * 0.5, a.y - ny * wa * 0.5, e.x - nx * we * 0.5, e.y - ny * we * 0.5, e.x, e.y, a.x, a.y]), fill)
  fill.setColor(TIP)
  canvas.drawCircle(e.x, e.y, 0.065 * e.k, fill)
}

export function drawDrums(b: Brush, s: RideScene): void {
  'worklet'
  const { canvas, fill, slow } = b
  const { ts, xs, parts, now, colors } = s
  layer(b, B.pads)
  for (let i = 0; i < DRUM_LANES; i++) tinted(b, TOPS[i], colors[i])
  layer(b, B.cadre)
  const lit = [0, 0, 0, 0, 0, 0, 0, 0]
  const lo = lowerBound(ts, now - BURST * slow)
  let end = lo
  while (end < ts.length && zOf(b, ts[end], now) < NOTE_FAR) {
    if (ts[end] <= now && s.active[parts[end]]) lit[xs[end]] = Math.max(lit[xs[end]], Math.exp((-7 * (now - ts[end])) / slow))
    end++
  }
  for (let lane = 0; lane < DRUM_LANES; lane++) {
    if (lit[lane] < 0.03) continue
    const x = b.cx + (laneX(lane, DRUM_LANES) * FOCAL) / HIT_Z
    const y = roadY(b, HIT_Z, 0.1)
    fill.setColor(colors[lane])
    fill.setAlphaf(0.75 * lit[lane])
    canvas.drawOval({ x: x - 18, y: y - 8, width: 36, height: 16 }, fill)
  }
  if (lit[KICK] > 0.03) band(b, HALF, HIT_Z - 0.35, HIT_Z + 0.35, 0.1, colors[KICK], 0.6 * lit[KICK])

  for (let i = end - 1; i >= lo; i--) {
    if (ts[i] <= now) break
    const z = zOf(b, ts[i], now)
    const lane = xs[i]
    const alpha = fadeIn(z) * (s.active[parts[i]] ? 1 : FADED)
    if (lane === KICK) {
      band(b, HALF + 0.04, z - KICK_DEPTH, z + KICK_DEPTH, 0.03, RIM, alpha)
      band(b, HALF - 0.04, z - KICK_DEPTH * 0.7, z + KICK_DEPTH * 0.7, 0.12, colors[KICK], alpha)
      continue
    }
    const ppm = FOCAL / z
    const x = roadX(b, laneX(lane, DRUM_LANES), z)
    const r = PUCK_R * ppm
    const flat = r * Math.min(0.62, (4.2 / z) * 0.8)
    const y = roadY(b, z)
    const thick = 0.17 * ppm
    shadowOval(b, x + r * 0.12, y + flat * 0.2, r * 1.12, flat * 1.1, alpha)
    fill.setColor(RIM)
    fill.setAlphaf(alpha)
    canvas.drawRRect({ rect: { x: x - r, y: y - flat - thick, width: r * 2, height: flat * 2 + thick }, rx: r, ry: flat }, fill)
    fill.setColor(colors[lane])
    fill.setAlphaf(alpha)
    canvas.drawOval({ x: x - r * 0.78, y: y - thick - flat * 0.8, width: r * 1.56, height: flat * 1.56 }, fill)
  }
  fill.setAlphaf(1)

  for (let i = lo; i < end && ts[i] <= now; i++) {
    if (!s.active[parts[i]] || xs[i] === KICK) continue
    burst(b, b.cx + (laneX(xs[i], DRUM_LANES) * FOCAL) / HIT_Z, roadY(b, HIT_Z, 0.1), colors[xs[i]], (now - ts[i]) / slow, i, 0.5)
  }
  for (const part of KIT) {
    const f = lit[part.lane]
    const cymbal = part.lane === 0 || part.lane === 1 || part.lane === 6
    const p = place(b, spot(part.at[0], part.at[1], part.at[2]))
    canvas.save()
    if (cymbal) canvas.rotate(5 * f * Math.sin((now * 26) / slow), p.x, p.y)
    else canvas.translate(0, 2.5 * f)
    layer(b, part.layer)
    if (part.shell) tinted(b, part.shell, colors[part.lane])
    flash(b, part.layer, f, colors[part.lane])
    canvas.restore()
  }
  for (let lane = 0; lane < DRUM_LANES; lane++) label(b, s.names[lane], b.cx + (laneX(lane, DRUM_LANES) * FOCAL) / HIT_Z, roadY(b, HIT_Z, 0.1), 8.2, 1)
  const kick = place(b, spot(0, 0.75, 4.35))
  label(b, s.names[KICK], kick.x, kick.y, 9, 1)
  drawStick(b, s, 0)
  drawStick(b, s, 1)
}
