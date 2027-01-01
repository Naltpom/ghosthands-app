import { BlurStyle, Canvas, createPicture, Group, Image, Picture, Skia, useImage, type SkPicture } from '@shopify/react-native-skia'
import { useEffect, useMemo } from 'react'
import { StyleSheet, useWindowDimensions } from 'react-native'
import { Easing, useDerivedValue, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated'
import { usePalette } from '../ui/palette'
import LIGHTS from './lights.json'

const W = 390
const H = 844
const WAVES = 4
const WARM = '#FFDFAE'
const DURATION_MS = 1800
/** Part de l'animation où la lumière du compte s'allume, après celles des autres. */
const FLARE_AT = 0.65

/** Lumières d'une vague, du fond de la salle vers l'avant : halo flou et point blanc. */
function wavePicture(wave: number, count: number, limbs: string[]): SkPicture {
  const paint = Skia.Paint()
  const blurs = new Map<number, ReturnType<typeof Skia.MaskFilter.MakeBlur>>()
  const blur = (r: number) => {
    const key = Math.ceil(r)
    if (!blurs.has(key)) blurs.set(key, Skia.MaskFilter.MakeBlur(BlurStyle.Normal, key, true))
    return blurs.get(key)!
  }
  return createPicture(canvas => {
    LIGHTS.slice(0, count).forEach(([x, y, r, color], i) => {
      if (i % WAVES !== wave) return
      paint.setColor(Skia.Color(limbs[color] ?? WARM))
      paint.setAlphaf(0.6)
      paint.setMaskFilter(blur(r * 2.2))
      canvas.drawCircle(x, y, r * 2.6, paint)
      paint.setColor(Skia.Color('white'))
      paint.setMaskFilter(null)
      canvas.drawCircle(x, y, r * 0.85, paint)
    })
  }, Skia.XYWHRect(0, 0, W, H))
}

function Wave({ picture, index, t }: { picture: SkPicture; index: number; t: SharedValue<number> }) {
  const opacity = useDerivedValue(() => Math.min(1, Math.max(0, (t.value - index * 0.13) / 0.2)))
  return <Group opacity={opacity} blendMode="plus"><Picture picture={picture} /></Group>
}

/** La salle vue de la scène : une lumière par autre inscrit, autant que la salle en contient, puis celle du compte sous
 * les quatre faisceaux. Tout est allumé d'emblée si le téléphone demande moins d'animations. */
export function Crowd({ others }: { others: number }) {
  const { width, height } = useWindowDimensions()
  const { limbs } = usePalette()
  const still = useReducedMotion()
  const scene = useImage(require('../../assets/joined/scene.webp'))
  const flare = useImage(require('../../assets/joined/flare.webp'))
  const front = useImage(require('../../assets/joined/front.webp'))
  const ready = !!scene && !!flare && !!front
  const t = useSharedValue(still ? 1 : 0)
  useEffect(() => { if (ready && !still) t.value = withTiming(1, { duration: DURATION_MS, easing: Easing.linear }) }, [ready, still, t])

  const pictures = useMemo(() => {
    const colors = [limbs.LH, limbs.RH, limbs.LF, limbs.RF]
    return Array.from({ length: WAVES }, (_, w) => wavePicture(w, others, colors))
  }, [others, limbs])
  const on = useDerivedValue(() => Easing.out(Easing.cubic)(Math.max(0, (t.value - FLARE_AT) / (1 - FLARE_AT))))

  const scale = Math.max(width / W, height / H)
  const fit = [{ translateX: (width - W * scale) / 2 }, { translateY: (height - H * scale) / 2 }, { scale }]
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Group transform={fit}>
        <Image image={scene} x={0} y={0} width={W} height={H} fit="fill" />
        {pictures.map((p, i) => <Wave key={i} picture={p} index={i} t={t} />)}
        <Image image={flare} x={0} y={0} width={W} height={H} fit="fill" blendMode="plus" opacity={on} />
        <Image image={front} x={0} y={0} width={W} height={H} fit="fill" />
      </Group>
    </Canvas>
  )
}
