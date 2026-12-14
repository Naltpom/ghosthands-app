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
const HIT_LINE_FROM_BOTTOM = 34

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
  const colorsByLimb = LIMBS.map(l => LIMB_COLORS[l])

  const picture = useDerivedValue(() => {
    'worklet'
    return createPicture(canvas => {
      const laneW = width / LANES.length
      const hitY = trackH - HIT_LINE_FROM_BOTTOM
      const span = VISIBLE_REAL_SECONDS * Math.max(scale.value, 0.3)
      const t0 = now.value - span * (HIT_LINE_FROM_BOTTOM / hitY)
      const t1 = now.value + span
      const line = Skia.Paint()
      line.setColor(Skia.Color(colors.line))
      for (let i = 1; i < LANES.length; i++) canvas.drawRect(Skia.XYWHRect(i * laneW, 0, 1, trackH), line)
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
      const paint = Skia.Paint()
      for (let i = lo; i < ts.length && ts[i] <= t1; i++) {
        const limb = limbs.value[i]
        const on = activeMask.value[limb]
        const y = hitY - ((ts[i] - now.value) / span) * hitY
        paint.setColor(Skia.Color(colorsByLimb[limb]))
        paint.setAlphaf(on ? 1 : 0.16)
        const x = lanes.value[i] * laneW + 4
        canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(x, y - 6, laneW - 8, 12), 6, 6), paint)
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
