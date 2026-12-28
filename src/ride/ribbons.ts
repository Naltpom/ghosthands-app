import { FOCAL } from '../game/slide/track'
import { BURST, drawRibbon } from '../game/slide/world'
import { lowerBound } from '../instruments/common/time'
import { burst, FADED, fadeIn, label, NOTE_FAR, RIM, roadX, roadY, zOf, type Brush, type RideScene } from './scene'
import { HIT_Z, RIDE_EYE } from './view'

/** Longueur mini d'un ruban, et écart laissé avant la note suivante (m). */
const SHORT = 0.9
const GAP = 0.25
const LABEL_FAR = 34
/** Une note tenue relance son éclat à cette cadence (par seconde réelle). */
const PULSE = 3

/** Notes tenues : un ruban par note, avalé par la ligne de jeu pendant qu'elle sonne. `at` donne le milieu et la demi-largeur
 * d'une note sur la piste (m), demi-largeur 0 hors du cadre ; `held` reçoit les notes qui sonnent et leur âge réel. */
export function drawRibbons(b: Brush, s: RideScene, at: (i: number) => [number, number], held: (i: number, age: number) => void): void {
  'worklet'
  const { canvas, fill, cx, horizon, slow } = b
  const { ts, ds, now, colors } = s
  const lo = lowerBound(ts, now - s.maxD - BURST * slow)
  let end = lo
  while (end < ts.length && zOf(b, ts[end], now) < NOTE_FAR) end++
  for (let i = end - 1; i >= lo; i--) {
    const from = zOf(b, ts[i], now)
    const to = Math.min(NOTE_FAR, Math.max(from + SHORT, zOf(b, ts[i] + ds[i], now) - GAP))
    const start = Math.max(HIT_Z, from)
    if (to <= start) continue
    const [x, half] = at(i)
    if (!half) continue
    const on = s.active[s.parts[i]] ?? true
    const alpha = fadeIn(from) * (on ? 1 : FADED)
    const rim = Math.min(0.06, half * 0.3)
    fill.setColor(RIM)
    fill.setAlphaf(alpha)
    drawRibbon(canvas, start, to, x, half, b.s, cx, horizon, RIDE_EYE, fill)
    fill.setColor(colors[s.hues[i]] ?? RIM)
    fill.setAlphaf(alpha)
    const inset = Math.min(0.14, (to - start) * 0.2)
    drawRibbon(canvas, start + inset, to - inset, x, half - rim, b.s, cx, horizon, RIDE_EYE, fill)
    fill.setAlphaf(1)
    if (on && start < LABEL_FAR && from > HIT_Z - 0.4) {
      const z = start + Math.min(0.55, (to - start) / 2)
      label(b, s.labels[i], roadX(b, x, z), roadY(b, z, 0.12), Math.min(17, (half * 1.5 * FOCAL) / z), Math.min(1, (LABEL_FAR - z) / 8))
    }
  }
  const y = roadY(b, HIT_Z, 0.12)
  for (let i = lo; i < end && ts[i] <= now; i++) {
    if (!(s.active[s.parts[i]] ?? true)) continue
    const age = (now - ts[i]) / slow
    const sounding = now < ts[i] + ds[i]
    if (sounding) held(i, age)
    if (!sounding && age >= BURST) continue
    const [x, half] = at(i)
    if (!half) continue
    const beat = age < BURST ? age : ((age * PULSE) % 1) * BURST
    burst(b, cx + (x * FOCAL) / HIT_Z, y, colors[s.hues[i]] ?? RIM, beat, i + Math.floor(age * PULSE), 0.3 + Math.min(0.35, half * 0.6))
  }
}
