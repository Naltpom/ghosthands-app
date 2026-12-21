import { BlurStyle, Skia } from '@shopify/react-native-skia'
import { memo } from 'react'
import { Image, StyleSheet, View } from 'react-native'
import { API_URL } from '../lib/config'
import { colors } from './theme'

const W = 90
const H = 160
const HUES = [195, 225, 255, 285, 320, 170]
const generated = new Map<number, { uri: string } | null>()

const absolute = (path: string | null | undefined) => (path ? (path.startsWith('http') ? path : API_URL + path) : null)

function hsl(h: number, s: number, l: number, a: number): string {
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))
  }
  return `rgba(${Math.round(f(0) * 255)}, ${Math.round(f(8) * 255)}, ${Math.round(f(4) * 255)}, ${a})`
}

/** Fond tiré de l'identifiant : trois halos de teintes froides voisines sur la nuit de l'app, toujours le même pour un
 * morceau. Petit PNG rendu une fois sur CPU puis agrandi : pas de surface GPU par écran ni par carte. */
function generatedSource(seed: number): { uri: string } | null {
  if (generated.has(seed)) return generated.get(seed) ?? null
  let x = Math.imul(seed, 2654435761) >>> 0
  const rand = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296 }
  const hue = HUES[Math.abs(seed) % HUES.length] + rand() * 16 - 8
  const surface = Skia.Surface.Make(W, H)
  let source: { uri: string } | null = null
  if (surface) {
    const canvas = surface.getCanvas()
    canvas.drawColor(Skia.Color(colors.bg))
    const paint = Skia.Paint()
    paint.setAntiAlias(true)
    paint.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 22, true))
    const halos: [number, number, number][] = [[0, 0.75, 0.55], [30 + rand() * 25, 0.7, 0.45], [-(30 + rand() * 25), 0.65, 0.4]]
    halos.forEach(([shift, s, l], i) => {
      paint.setColor(Skia.Color(hsl((hue + shift + 360) % 360, s, l, i === 0 ? 0.75 : 0.6)))
      canvas.drawCircle(W * (0.15 + rand() * 0.7), H * (0.12 + i * 0.32 + rand() * 0.12), W * (0.35 + rand() * 0.25), paint)
    })
    surface.flush()
    source = { uri: `data:image/png;base64,${surface.makeImageSnapshot().encodeToBase64()}` }
  }
  generated.set(seed, source)
  return source
}

/** Fond plein écran d'un morceau : sa photo de fond ou le fond dessiné par l'API, sinon son image carrée floutée,
 * sinon un fond généré. Un voile garde le texte et la scène lisibles par-dessus, plus léger sur un fond déjà sombre. */
export const SongBackdrop = memo(function SongBackdrop({ seed, background, image, sharp }: {
  seed: number; background?: string | null; image?: string | null; sharp?: boolean
}) {
  const photo = absolute(background)
  const cover = photo ? null : absolute(image)
  const source = photo || cover ? { uri: (photo ?? cover) as string } : generatedSource(seed)
  const light = photo ? photo.includes('/backdrops/') : !cover
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {source && (
        <Image source={source} style={StyleSheet.absoluteFill} resizeMode="cover" fadeDuration={0}
          blurRadius={photo ? (sharp ? 0 : 2) : cover ? 24 : 6} accessibilityIgnoresInvertColors />
      )}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: light ? 'rgba(13, 18, 32, 0.25)' : 'rgba(13, 18, 32, 0.55)' }]} />
    </View>
  )
})
