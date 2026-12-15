import { BlendMode, Canvas, createPicture, FilterMode, MipmapMode, PaintStyle, Picture, Skia, TileMode, useImage, type SkImage } from '@shopify/react-native-skia'
import { useEffect } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated'
import { LANES, LIMB_COLORS, LIMBS, type Hit, type Limb } from '../lib/practice'
import { KIT_H, KIT_LAYERS, KIT_W } from './kit'
import { colors } from './theme'
import { useT } from '../lib/usePrefs'
import type { Key } from '../lib/i18n'
import type { VisualStyle } from '../lib/prefs'

export interface Clock { wallMs: number; song: number; rate: number }

interface Props {
  hits: Hit[]
  beats: number[]
  beatsPerBar: number
  clock: Clock
  active: Limb[]
  viewRate: number
  width: number
  height: number
  look: VisualStyle
}

const LABEL_H = 24
const VISIBLE_REAL_SECONDS = 2.4
const FLASH_REAL_SECONDS = 0.22
const KIT_ANIM_REAL_SECONDS = 0.5
const KIT_SHARE = 0.52
const LANE_BG = ['#0F1729', '#0C1322']
// Anneau de chaque pad : pédales violettes, cymbales dorées, fûts clairs, grosse caisse rouge.
const RING = ['#A78BFA', '#E8B931', '#E8B931', '#E2E8F0', '#CBD5E1', '#CBD5E1', '#CBD5E1', '#E8B931', '#F43F5E']

/** Piste qui défile : l'heure du morceau est recalculée à chaque image sur le fil de l'interface. */
export function Highway({ hits, beats, beatsPerBar, clock, active, viewRate, width, height, look }: Props) {
  const images: (SkImage | null)[] = KIT_LAYERS.map(l => useImage(l.image))
  const { t } = useT()
  const times = useSharedValue<number[]>([])
  const lanes = useSharedValue<number[]>([])
  const limbs = useSharedValue<number[]>([])
  const beatTs = useSharedValue<number[]>([])
  const barEvery = useSharedValue(beatsPerBar)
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
  useEffect(() => {
    beatTs.value = beats
    barEvery.value = beatsPerBar
  }, [beats, beatsPerBar, beatTs, barEvery])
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

  const kit = look === 1
  const trackH = kit ? height : height - LABEL_H
  const laneW = width / LANES.length
  const padR = Math.min(laneW * 0.4, 26)
  const ks = Math.min(width / KIT_W, (height * KIT_SHARE) / KIT_H)
  const kx = (width - KIT_W * ks) / 2
  const ky = height - KIT_H * ks
  const laneX = LANES.map((_, i) => {
    const l = KIT_LAYERS.find(k => k.lane === i)
    return kit && l ? kx + (l.x + l.w / 2) * ks : i * laneW + laneW / 2
  })
  const sorted = [...laneX].sort((a, b) => a - b)
  const gap = Math.min(laneW, ...sorted.slice(1).map((x, i) => x - sorted[i]))
  const hitY = kit ? ky + 24 * ks : trackH - padR - 10
  const limbColors = LIMBS.map(l => LIMB_COLORS[l])

  const picture = useDerivedValue(() => {
    'worklet'
    return createPicture(canvas => {
      const slow = Math.max(scale.value, 0.3)
      const span = VISIBLE_REAL_SECONDS * slow
      const flash = (kit ? KIT_ANIM_REAL_SECONDS : FLASH_REAL_SECONDS) * slow
      const t = now.value
      const yOf = (at: number) => hitY - ((at - t) / span) * hitY

      const fillP = Skia.Paint()
      fillP.setAntiAlias(true)
      const strokeP = Skia.Paint()
      strokeP.setAntiAlias(true)
      strokeP.setStyle(PaintStyle.Stroke)

      if (kit) {
        const bg = Skia.Paint()
        bg.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(0, trackH),
          [Skia.Color(colors.highway), Skia.Color('#0B1222'), Skia.Color('#070B14')], [0, 0.55, 1], TileMode.Clamp))
        canvas.drawRect(Skia.XYWHRect(0, 0, width, trackH), bg)
        fillP.setColor(Skia.Color('rgba(148,163,184,0.06)'))
        for (let lane = 0; lane < LANES.length; lane++) canvas.drawRect(Skia.XYWHRect(laneX[lane] - 0.5, 0, 1, hitY), fillP)
      } else {
        for (let lane = 0; lane < LANES.length; lane++) {
          fillP.setColor(Skia.Color(LANE_BG[lane % 2]))
          canvas.drawRect(Skia.XYWHRect(lane * laneW, 0, laneW, trackH), fillP)
        }
      }

      const bs = beatTs.value
      let b = 0
      let hiB = bs.length
      while (b < hiB) {
        const mid = (b + hiB) >> 1
        if (bs[mid] < t) b = mid + 1
        else hiB = mid
      }
      for (; b < bs.length && bs[b] <= t + span; b++) {
        const bar = b % barEvery.value === 0
        fillP.setColor(Skia.Color(bar ? 'rgba(148,163,184,0.22)' : 'rgba(148,163,184,0.08)'))
        const by = yOf(bs[b])
        if (by <= hitY) canvas.drawRect(Skia.XYWHRect(0, by - (bar ? 1 : 0.5), width, bar ? 2 : 1), fillP)
      }

      const line = Skia.Paint()
      line.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(width, 0),
        [Skia.Color('rgba(125,211,252,0)'), Skia.Color('rgba(125,211,252,0.7)'), Skia.Color('rgba(125,211,252,0)')], [0, 0.5, 1], TileMode.Clamp))
      canvas.drawRect(Skia.XYWHRect(0, hitY - 1, width, 2), line)

      const ts = times.value
      let lo = 0
      let hi = ts.length
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (ts[mid] < t - flash) lo = mid + 1
        else hi = mid
      }
      const litLimb = [-1, -1, -1, -1, -1, -1, -1, -1, -1]
      const litAge = [0, 0, 0, 0, 0, 0, 0, 0, 0]
      const noteW = Math.min(gap * 0.78, 56)
      for (let i = lo; i < ts.length && ts[i] <= t + span; i++) {
        const lane = lanes.value[i]
        const limb = limbs.value[i]
        const on = activeMask.value[limb]
        if (ts[i] <= t) {
          if (on) { litLimb[lane] = limb; litAge[lane] = (t - ts[i]) / flash }
          continue
        }
        const y = yOf(ts[i])
        const rect = Skia.RRectXY(Skia.XYWHRect(laneX[lane] - noteW / 2, y - 7, noteW, 14), 7, 7)
        if (on) {
          fillP.setColor(Skia.Color(limbColors[limb]))
          canvas.drawRRect(rect, fillP)
          fillP.setColor(Skia.Color('rgba(255,255,255,0.35)'))
          canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(laneX[lane] - noteW / 2 + 4, y - 5, noteW - 8, 3), 1.5, 1.5), fillP)
        } else {
          strokeP.setStrokeWidth(1.5)
          strokeP.setColor(Skia.Color(limbColors[limb]))
          strokeP.setAlphaf(0.35)
          canvas.drawRRect(rect, strokeP)
        }
      }

      const fade = Skia.Paint()
      fade.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(0, 48),
        [Skia.Color(colors.highway), Skia.Color('rgba(15,23,42,0)')], null, TileMode.Clamp))
      canvas.drawRect(Skia.XYWHRect(0, 0, width, 48), fade)

      if (kit) {
        const img = Skia.Paint()
        img.setAntiAlias(true)
        const tint = Skia.Paint()
        for (let k = 0; k < KIT_LAYERS.length; k++) {
          const layer = KIT_LAYERS[k]
          const image = images[k]
          if (!image) continue
          const limb = layer.lane >= 0 ? litLimb[layer.lane] : -1
          const a = limb >= 0 ? Math.min(1, litAge[layer.lane]) : 1
          const f = 1 - a
          const src = Skia.XYWHRect(0, 0, image.width(), image.height())
          const dst = Skia.XYWHRect(kx + layer.x * ks, ky + layer.y * ks, layer.w * ks, layer.h * ks)
          const px = kx + layer.px * ks
          const py = ky + layer.py * ks
          if (f > 0) {
            const cx = kx + (layer.x + layer.w / 2) * ks
            const cy = ky + (layer.y + layer.h / 2) * ks
            const r = Math.max(layer.w, layer.h) * 0.62 * ks
            const glow = Skia.Paint()
            glow.setShader(Skia.Shader.MakeRadialGradient(Skia.Point(cx, cy), r,
              [Skia.Color(limbColors[limb]), Skia.Color('rgba(0,0,0,0)')], null, TileMode.Clamp))
            glow.setAlphaf(0.5 * f)
            canvas.drawCircle(cx, cy, r, glow)
            const beam = Skia.Paint()
            beam.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, hitY), Skia.Point(0, cy),
              [Skia.Color(limbColors[limb]), Skia.Color('rgba(0,0,0,0)')], null, TileMode.Clamp))
            beam.setAlphaf(0.6 * f)
            canvas.drawRect(Skia.XYWHRect(laneX[layer.lane] - noteW / 2, hitY, noteW, Math.max(0, cy - hitY)), beam)
          }
          canvas.save()
          if (f > 0) {
            if (layer.kind === 'cymbal') canvas.rotate(6 * f * Math.sin(a * Math.PI * 4), px, py)
            else if (layer.kind === 'drum') {
              const k2 = 1 + 0.06 * f * f
              canvas.translate(px, py)
              canvas.scale(k2, k2)
              canvas.translate(-px, -py)
            } else if (layer.kind === 'pedal') canvas.translate(0, 8 * ks * f)
          }
          canvas.drawImageRectOptions(image, src, dst, FilterMode.Linear, MipmapMode.None, img)
          if (f > 0) {
            tint.setColorFilter(Skia.ColorFilter.MakeBlend(Skia.Color(limbColors[limb]), BlendMode.SrcIn))
            tint.setAlphaf(0.3 * f * f)
            canvas.drawImageRectOptions(image, src, dst, FilterMode.Linear, MipmapMode.None, tint)
          }
          canvas.restore()
        }
        return
      }

      fillP.setColor(Skia.Color('#0A101D'))
      canvas.drawRect(Skia.XYWHRect(0, hitY, width, trackH - hitY), fillP)
      for (let lane = 0; lane < LANES.length; lane++) {
        const cx = lane * laneW + laneW / 2
        const limb = litLimb[lane]
        const f = limb >= 0 ? 1 - Math.min(1, litAge[lane]) : 0
        if (f > 0) {
          const glow = Skia.Paint()
          glow.setShader(Skia.Shader.MakeRadialGradient(Skia.Point(cx, hitY), padR * 2,
            [Skia.Color(limbColors[limb]), Skia.Color('rgba(0,0,0,0)')], null, TileMode.Clamp))
          glow.setAlphaf(0.55 * f)
          canvas.drawCircle(cx, hitY, padR * 2, glow)
        }
        fillP.setColor(Skia.Color('#111A2E'))
        canvas.drawCircle(cx, hitY, padR, fillP)
        if (f > 0) {
          fillP.setColor(Skia.Color(limbColors[limb]))
          fillP.setAlphaf(0.35 + 0.65 * f)
          canvas.drawCircle(cx, hitY, padR, fillP)
          fillP.setAlphaf(1)
          strokeP.setStrokeWidth(2)
          strokeP.setColor(Skia.Color(limbColors[limb]))
          strokeP.setAlphaf(f)
          canvas.drawCircle(cx, hitY, padR + 4 + (1 - f) * padR * 0.6, strokeP)
        }
        strokeP.setStrokeWidth(2.5)
        strokeP.setColor(Skia.Color(RING[lane]))
        strokeP.setAlphaf(f > 0 ? 1 : 0.75)
        canvas.drawCircle(cx, hitY, padR, strokeP)
        fillP.setColor(Skia.Color(RING[lane]))
        fillP.setAlphaf(0.18)
        canvas.drawCircle(cx, hitY, padR * 0.38, fillP)
        fillP.setAlphaf(1)
      }
    }, { width, height: trackH })
  })

  return (
    <View style={[styles.box, { width, height }]}>
      <Canvas style={{ width, height: trackH }}>
        <Picture picture={picture} />
      </Canvas>
      {!kit && (
        <View style={styles.labels} importantForAccessibility="no-hide-descendants">
          {LANES.map((name, i) => <Text key={name} style={[styles.label, { width: laneW }]} numberOfLines={1} adjustsFontSizeToFit>{t(`lane.${i}` as Key)}</Text>)}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.highway, borderRadius: 20, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  labels: { flexDirection: 'row', height: LABEL_H, alignItems: 'flex-start' },
  label: { color: colors.mute, fontSize: 10, fontWeight: '600', textAlign: 'center' },
})
