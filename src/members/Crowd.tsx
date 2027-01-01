import {
  Atlas, BlendColor, BlurStyle, Canvas, Circle, Fill, Group, Image, LinearGradient, Rect, rect, Skia, useImage, useRSXformBuffer, vec,
  type SkImage,
} from '@shopify/react-native-skia'
import { useEffect, useMemo } from 'react'
import { StyleSheet, useWindowDimensions } from 'react-native'
import { useDerivedValue, type SharedValue } from 'react-native-reanimated'
import { usePalette } from '../ui/palette'
import LIGHTS from './lights.json'
import { beamAim, beamGlow, BEAT, CONFETTI, confetti, DROP, ease, FIRST_BEAT, hit, jump, kick, lightGlow, waveRadius, zoom } from './show'

const W = 390
const H = 844
const HORIZON = H / 2
const ME = { x: W / 2, y: H * 0.665 }
const WARM = '#FFDFAE'
const LAMPS = [-0.1, 0.27, 0.73, 1.1].map(x => x * W)
const LAMP_Y = -H * 0.05
const CELL = 96
/** Rayon d'une lumière dans sa case ; le halo occupe le reste. */
const CORE = 7
const PAPER = { w: 14, h: 9 }

/** Une case par couleur, dessinée une fois : les centaines de lumières partent en un seul appel. */
function glowSprites(colors: string[]): SkImage | null {
  const surface = Skia.Surface.Make(CELL * colors.length, CELL)
  if (!surface) return null
  const canvas = surface.getCanvas()
  const paint = Skia.Paint()
  const halo = Skia.MaskFilter.MakeBlur(BlurStyle.Normal, CORE * 1.5, true)
  colors.forEach((color, i) => {
    const x = (i + 0.5) * CELL
    paint.setColor(Skia.Color(color))
    paint.setAlphaf(0.6)
    paint.setMaskFilter(halo)
    canvas.drawCircle(x, CELL / 2, CORE * 2.4, paint)
    paint.setColor(Skia.Color('white'))
    paint.setMaskFilter(null)
    canvas.drawCircle(x, CELL / 2, CORE * 0.85, paint)
  })
  return surface.makeImageSnapshot()
}

function paperSprites(colors: string[]): SkImage | null {
  const surface = Skia.Surface.Make(PAPER.w * colors.length, PAPER.h)
  if (!surface) return null
  const paint = Skia.Paint()
  colors.forEach((color, i) => {
    paint.setColor(Skia.Color(color))
    surface.getCanvas().drawRect(Skia.XYWHRect(i * PAPER.w + 1, 1, PAPER.w - 2, PAPER.h - 2), paint)
  })
  return surface.makeImageSnapshot()
}

function Lights({ count, colors, t }: { count: number; colors: string[]; t: SharedValue<number> }) {
  const lights = useMemo(() => LIGHTS.slice(0, count).map(([x, y, r, color]) =>
    ({ x, y, size: r / CORE, color, far: Math.hypot(x - ME.x, (y - ME.y) * 2.2) })), [count])
  const image = useMemo(() => glowSprites([...colors, WARM]), [colors])
  const sprites = useMemo(() => lights.map(l => rect(l.color * CELL, 0, CELL, CELL)), [lights])
  const transforms = useRSXformBuffer(lights.length, (form, i) => {
    'worklet'
    const l = lights[i]
    const s = l.size * lightGlow(t.value, i, l.far)
    const sway = Math.sin((t.value / BEAT) * Math.PI + l.x * 0.02) * l.size * 9
    form.set(s, 0, l.x + sway - (s * CELL) / 2, l.y + jump(t.value, i % 2) * l.size * 1.5 - (s * CELL) / 2)
  })
  return <Group blendMode="plus"><Atlas image={image} sprites={sprites} transforms={transforms} /></Group>
}

function Confetti({ colors, t }: { colors: string[]; t: SharedValue<number> }) {
  const image = useMemo(() => paperSprites([...colors, '#FFFFFF']), [colors])
  const sprites = useMemo(() => Array.from({ length: CONFETTI }, (_, i) =>
    rect((i % (colors.length + 1)) * PAPER.w, 0, PAPER.w, PAPER.h)), [colors])
  const transforms = useRSXformBuffer(CONFETTI, (form, i) => {
    'worklet'
    const p = confetti(t.value, i)
    const c = p.size * Math.cos(p.angle)
    const s = p.size * Math.sin(p.angle)
    form.set(c, s, p.x - (c * PAPER.w - s * PAPER.h) / 2, p.y - (s * PAPER.w + c * PAPER.h) / 2)
  })
  return <Atlas image={image} sprites={sprites} transforms={transforms} />
}

function Beam({ image, index, color, t }: { image: SkImage | null; index: number; color: string; t: SharedValue<number> }) {
  const x = LAMPS[index]
  const transform = useDerivedValue(() =>
    [{ translateX: x }, { translateY: LAMP_Y }, { rotate: Math.atan2(x - beamAim(t.value, index, ME.x), ME.y - LAMP_Y) }])
  const opacity = useDerivedValue(() => beamGlow(t.value, index))
  const flash = useDerivedValue(() => 0.1 * hit(t.value, FIRST_BEAT + index * BEAT, 7))
  return (
    <Group blendMode="plus">
      <Group transform={transform} opacity={opacity}>
        <Image image={image} x={-105} y={-50} width={210} height={690} fit="fill"><BlendColor color={color} mode="srcIn" /></Image>
      </Group>
      <Rect x={0} y={0} width={W} height={H} color={color} opacity={flash} />
    </Group>
  )
}

function Rank({ image, rank, t }: { image: SkImage | null; rank: number; t: SharedValue<number> }) {
  const transform = useDerivedValue(() => [{ translateY: jump(t.value, rank) }])
  return <Group transform={transform}><Image image={image} x={0} y={0} width={W} height={H} fit="fill" /></Group>
}

/** La salle vue de la scène, à l'heure `t` du spectacle : une lumière par autre inscrit, autant que la salle en
 * contient, puis celle du compte sous les quatre faisceaux. `onReady` : les images sont chargées. */
export function Crowd({ others, t, onReady }: { others: number; t: SharedValue<number>; onReady: () => void }) {
  const { width, height } = useWindowDimensions()
  const { limbs } = usePalette()
  const scene = useImage(require('../../assets/joined/scene.webp'))
  const beam = useImage(require('../../assets/joined/beam.webp'))
  const flare = useImage(require('../../assets/joined/flare.webp'))
  const front0 = useImage(require('../../assets/joined/front0.webp'))
  const front1 = useImage(require('../../assets/joined/front1.webp'))
  const ready = !!scene && !!beam && !!flare && !!front0 && !!front1
  useEffect(() => { if (ready) onReady() }, [ready, onReady])
  const colors = useMemo(() => [limbs.LH, limbs.RH, limbs.LF, limbs.RF], [limbs])

  const scale = Math.max(width / W, height / H)
  const camera = useDerivedValue(() => {
    const shake = 9 * hit(t.value, DROP, 6)
    return [
      { translateX: width / 2 + shake * Math.sin(t.value * 71) }, { translateY: (height - H * scale) / 2 + ME.y * scale + shake * Math.cos(t.value * 57) },
      { scale: scale * zoom(t.value) }, { translateX: -ME.x }, { translateY: -ME.y },
    ]
  })
  const flareOn = useDerivedValue(() => Math.min(1, 0.8 * ease(t.value, DROP, 0.08) + 0.2 * kick(t.value) * ease(t.value, DROP, 0.1)))
  const flareSize = useDerivedValue(() => [{ scale: 1.04 + 1.6 * hit(t.value, DROP, 5) + 0.14 * kick(t.value) }])
  const flash = useDerivedValue(() => 0.9 * hit(t.value, DROP, 6))
  const wave = useDerivedValue(() => Math.max(0, waveRadius(t.value)))
  const waveOn = useDerivedValue(() => 0.5 * hit(wave.value, 1, 0.006))
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      {ready && (
        <>
          <Group transform={camera}>
            <Image image={scene} x={0} y={0} width={W} height={H} fit="fill" />
            <Group clip={rect(-W, -H, 3 * W, H + HORIZON)}>
              {colors.map((c, i) => <Beam key={i} image={beam} index={i} color={c} t={t} />)}
            </Group>
            <Lights count={others} colors={colors} t={t} />
            <Group clip={rect(-W, HORIZON, 3 * W, H)} blendMode="plus">
              <Group origin={vec(ME.x, ME.y)} transform={[{ scaleY: 1 / 2.2 }]}>
                <Circle cx={ME.x} cy={ME.y} r={wave} style="stroke" strokeWidth={5} color={WARM} opacity={waveOn} />
              </Group>
            </Group>
            <Group origin={vec(ME.x, ME.y)} transform={flareSize} blendMode="plus">
              <Image image={flare} x={0} y={0} width={W} height={H} fit="fill" opacity={flareOn} />
            </Group>
            <Rank image={front0} rank={0} t={t} />
            <Rank image={front1} rank={1} t={t} />
          </Group>
          <Group transform={[{ translateX: (width - W * scale) / 2 }, { translateY: (height - H * scale) / 2 }, { scale }]}><Confetti colors={colors} t={t} /></Group>
          <Rect x={0} y={height * 0.74} width={width} height={height * 0.26}>
            <LinearGradient start={vec(0, height * 0.74)} end={vec(0, height)} positions={[0, 0.55, 1]} colors={['#04060B00', '#04060BDB', '#04060B']} />
          </Rect>
          <Fill color="#FFF6E5" opacity={flash} />
        </>
      )}
    </Canvas>
  )
}
