import { FOCAL } from '../game/slide/track'
import { WHITE } from '../game/slide/world'
import { fingerAt, stopAt } from '../instruments/strings/model'
import { drawRibbons } from './ribbons'
import { label, layer, place, roadY, tinted, type Brush, type RideScene } from './scene'
import { SHEETS } from './sheets'
import { GUITAR_STRINGS, HIT_Z, laneX, stringSpot, VIOLIN_STRINGS, spot } from './view'

const { guitare: G, violon: V } = SHEETS
const GUITAR_TOPS = [G.top0, G.top1, G.top2, G.top3, G.top4, G.top5]
const VIOLIN_TOPS = [V.top0, V.top1, V.top2, V.top3]
/** Archet : point de contact sur les cordes, course, et penché d'une corde à l'autre (degrés). */
const CONTACT = [0, 1.5, 5.03]
const TRAVEL = 1.43
const LEAN = 4.9

/** Guitare et violon : un couloir par corde, grave à gauche ; le doigt se pose sur le manche et la corde vibre. */
export function drawStringRide(b: Brush, s: RideScene, frets: boolean): void {
  'worklet'
  const { canvas, fill, stroke, cx } = b
  const { colors } = s
  const count = colors.length
  const strings = frets ? GUITAR_STRINGS : VIOLIN_STRINGS
  const lane = (row: number) => {
    return laneX(count - 1 - row, count)
  }
  const sheet = frets ? SHEETS.guitare : SHEETS.violon
  layer(b, sheet.pads)
  for (let i = 0; i < count; i++) tinted(b, frets ? GUITAR_TOPS[i] : VIOLIN_TOPS[i], colors[count - 1 - i])
  layer(b, sheet.cadre)
  const ringing = new Array<number>(count).fill(-1)
  const ages = new Array<number>(count).fill(9)
  const half = laneX(1, count) - laneX(0, count)
  drawRibbons(b, s, i => {
    return [lane(s.xs[i]), half * (frets ? 0.38 : 0.27)]
  }, (i, age) => {
    ringing[s.xs[i]] = i
    ages[s.xs[i]] = age
  })
  const y = roadY(b, HIT_Z, 0.12)
  for (let row = 0; row < count; row++) {
    const on = ringing[row] >= 0
    const x = cx + (lane(row) * FOCAL) / HIT_Z
    const nut = place(b, stringSpot(strings, row, count, 0))
    if (on) {
      fill.setColor(colors[row])
      fill.setAlphaf(0.35 + 0.5 * Math.exp(-6 * ages[row]))
      canvas.drawOval({ x: x - half * 24, y: y - 9, width: half * 48, height: 18 }, fill)
      fill.setAlphaf(1)
    }
    stroke.setColor(colors[row])
    stroke.setAlphaf(on ? 0.85 : 0.22)
    stroke.setStrokeWidth(on ? 2 : 1.2)
    canvas.drawLine(x, y + 8, nut.x, nut.y, stroke)
  }
  stroke.setAlphaf(1)
  for (let i = 0; i < count; i++) label(b, s.names[i], cx + (laneX(i, count) * FOCAL) / HIT_Z, y + 4, 11, 1)
  layer(b, sheet.body)

  let last = -1
  for (let row = count - 1; row >= 0; row--) {
    const i = ringing[row]
    if (i < 0) continue
    if (last < 0 || s.ts[i] > s.ts[last]) last = i
    const stop = s.stops[i]
    const a = place(b, stringSpot(strings, row, count, stop > 0 ? fingerAt(stop, frets) : 0))
    const z = place(b, stringSpot(strings, row, count, 1))
    const shake = Math.sin(s.now * 90 + row) * (0.5 + Math.exp(-5 * ages[row]))
    stroke.setColor(colors[row])
    stroke.setStrokeWidth(5)
    stroke.setAlphaf(0.35)
    canvas.drawLine(a.x, a.y, z.x + shake, z.y, stroke)
    stroke.setStrokeWidth(2)
    stroke.setAlphaf(1)
    canvas.drawLine(a.x, a.y, z.x + shake, z.y, stroke)
    if (stop <= 0) continue
    const r = frets ? Math.max(6, 0.15 * a.k) : 0.085 * a.k
    fill.setColor(colors[row])
    canvas.drawCircle(a.x, a.y, r, fill)
    stroke.setColor(WHITE)
    stroke.setStrokeWidth(1.4)
    canvas.drawCircle(a.x, a.y, r, stroke)
    if (s.fingers[i] > 0) label(b, String(s.fingers[i]), a.x, a.y, Math.min(11, r * 1.5), 1)
  }
  if (frets || !s.bows.length) return
  let i = last
  if (i < 0) for (i = 0; i < s.ts.length - 1 && s.ts[i + 1] <= s.now;) i++
  const [from, to] = s.bows[i]
  const f = Math.min(1, Math.max(0, (s.now - s.ts[i]) / Math.max(0.15, s.ds[i])))
  const hold = place(b, spot(CONTACT[0], CONTACT[1], CONTACT[2]))
  canvas.save()
  canvas.translate(-(from + (to - from) * f) * TRAVEL * hold.k, 0)
  canvas.rotate((s.xs[i] - (count - 1) / 2) * LEAN, hold.x, hold.y)
  layer(b, SHEETS.violon.bow)
  canvas.restore()
}
