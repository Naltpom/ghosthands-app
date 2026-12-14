import { Canvas, createPicture, Picture, Skia } from '@shopify/react-native-skia'
import { useEffect } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated'
import { LANES, LIMB_COLORS, LIMBS, type Hit, type Limb } from '../lib/practice'
import { colors } from './theme'

export interface Clock { wallMs: number; song: number; rate: number }

interface Props {
  hits: Hit[]
  clock: Clock
  active: Limb[]
  viewRate: number
  width: number
  height: number
}

const LABEL_H = 26
const VISIBLE_REAL_SECONDS = 2.4
const KIT_SHARE = 0.36
const FLASH_REAL_SECONDS = 0.14

type Kind = 'pedal' | 'cymbal' | 'drum' | 'kick'
// Par couloir : forme, largeur (part du couloir), hauteur (part de la batterie), hauteur du centre (part de la batterie).
const KIT: { kind: Kind; w: number; h: number; y: number; fill: string }[] = [
  { kind: 'pedal', w: 0.6, h: 0.32, y: 0.62, fill: '#334155' },
  { kind: 'cymbal', w: 0.95, h: 0.12, y: 0.2, fill: '#D4A017' },
  { kind: 'cymbal', w: 1.0, h: 0.14, y: 0.14, fill: '#E0B430' },
  { kind: 'drum', w: 0.9, h: 0.2, y: 0.38, fill: '#F1F5F9' },
  { kind: 'drum', w: 0.8, h: 0.17, y: 0.22, fill: '#E2E8F0' },
  { kind: 'drum', w: 0.8, h: 0.17, y: 0.22, fill: '#E2E8F0' },
  { kind: 'drum', w: 0.95, h: 0.22, y: 0.48, fill: '#F1F5F9' },
  { kind: 'cymbal', w: 1.0, h: 0.14, y: 0.18, fill: '#D4A017' },
  { kind: 'kick', w: 0.95, h: 0.4, y: 0.7, fill: '#9F1239' },
]

/** Piste qui défile : l'heure du morceau est recalculée à chaque image sur le fil de l'interface. */
export function Highway({ hits, clock, active, viewRate, width, height }: Props) {
  const times = useSharedValue<number[]>([])
  const lanes = useSharedValue<number[]>([])
  const limbs = useSharedValue<number[]>([])
  const activeMask = useSharedValue<boolean[]>([true, true, true, true])
  const wall = useSharedValue(clock.wallMs)
  const song = useSharedValue(clock.song)
  const rate = useSharedValue(clock.rate)
  const scale = useSharedValue(viewRate)
  const now = useSharedValue(clock.song)

  useEffect(() => {
    times.value = hits.map(h => h.t)
    lanes.value = hits.map(h => h.lane)
    limbs.value = hits.map(h => LIMBS.indexOf(h.limb))
  }, [hits, times, lanes, limbs])
  useEffect(() => { activeMask.value = LIMBS.map(l => active.includes(l)) }, [active, activeMask])
  useEffect(() => {
    wall.value = clock.wallMs
    song.value = clock.song
    rate.value = clock.rate
    now.value = clock.song
  }, [clock, wall, song, rate, now])
  useEffect(() => { scale.value = viewRate }, [viewRate, scale])

  useFrameCallback(() => {
    'worklet'
    now.value = song.value + ((Date.now() - wall.value) / 1000) * rate.value
  })

  const trackH = height - LABEL_H
  const kitH = trackH * KIT_SHARE
  const colorsByLimb = LIMBS.map(l => LIMB_COLORS[l])

  const picture = useDerivedValue(() => {
    'worklet'
    return createPicture(canvas => {
      const laneW = width / LANES.length
      const hitY = trackH - kitH
      const span = VISIBLE_REAL_SECONDS * Math.max(scale.value, 0.3)
      const t0 = now.value - FLASH_REAL_SECONDS * Math.max(scale.value, 0.3)
      const t1 = now.value + span
      const line = Skia.Paint()
      line.setColor(Skia.Color(colors.line))
      for (let i = 1; i < LANES.length; i++) canvas.drawRect(Skia.XYWHRect(i * laneW, 0, 1, hitY), line)
      const floor = Skia.Paint()
      floor.setColor(Skia.Color('#0B1020'))
      canvas.drawRect(Skia.XYWHRect(0, hitY, width, kitH), floor)
      const glow = Skia.Paint()
      glow.setColor(Skia.Color(colors.accent))
      canvas.drawRect(Skia.XYWHRect(0, hitY - 1.5, width, 3), glow)
      const ts = times.value
      let lo = 0
      let hi = ts.length
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (ts[mid] < t0) lo = mid + 1
        else hi = mid
      }
      const lit = [-1, -1, -1, -1, -1, -1, -1, -1, -1]
      const paint = Skia.Paint()
      for (let i = lo; i < ts.length && ts[i] <= t1; i++) {
        const limb = limbs.value[i]
        const on = activeMask.value[limb]
        if (ts[i] <= now.value) {
          if (on) lit[lanes.value[i]] = limb
          continue
        }
        const y = hitY - ((ts[i] - now.value) / span) * hitY
        paint.setColor(Skia.Color(colorsByLimb[limb]))
        paint.setAlphaf(on ? 1 : 0.16)
        const x = lanes.value[i] * laneW + 4
        canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(x, y - 6, laneW - 8, 12), 6, 6), paint)
      }
      const piece = Skia.Paint()
      const rim = Skia.Paint()
      rim.setColor(Skia.Color('#0B0E14'))
      const halo = Skia.Paint()
      for (let lane = 0; lane < KIT.length; lane++) {
        const k = KIT[lane]
        const w = laneW * k.w
        const h = k.kind === 'kick' ? Math.min(kitH * k.h, w) : kitH * k.h
        const cx = lane * laneW + laneW / 2
        const cy = hitY + kitH * k.y
        const rect = Skia.XYWHRect(cx - w / 2, cy - h / 2, w, h)
        if (lit[lane] >= 0) {
          halo.setColor(Skia.Color(colorsByLimb[lit[lane]]))
          halo.setAlphaf(0.55)
          const g = 6
          const big = Skia.XYWHRect(cx - w / 2 - g, cy - h / 2 - g, w + 2 * g, h + 2 * g)
          if (k.kind === 'pedal') canvas.drawRRect(Skia.RRectXY(big, 8, 8), halo)
          else canvas.drawOval(big, halo)
        }
        piece.setColor(Skia.Color(lit[lane] >= 0 ? colorsByLimb[lit[lane]] : k.fill))
        if (k.kind === 'pedal') {
          canvas.drawRRect(Skia.RRectXY(rect, 6, 6), piece)
        } else {
          canvas.drawOval(Skia.XYWHRect(cx - w / 2 - 2, cy - h / 2 - 2, w + 4, h + 4), rim)
          canvas.drawOval(rect, piece)
        }
      }
    }, { width, height: trackH })
  })

  return (
    <View style={[styles.box, { width, height }]}>
      <Canvas style={{ width, height: trackH }}>
        <Picture picture={picture} />
      </Canvas>
      <View style={styles.labels}>
        {LANES.map(name => <Text key={name} style={[styles.label, { width: width / LANES.length }]} numberOfLines={2}>{name}</Text>)}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.highway, borderRadius: 16, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  labels: { flexDirection: 'row', height: LABEL_H, alignItems: 'center' },
  label: { color: colors.mute, fontSize: 9, textAlign: 'center' },
})
