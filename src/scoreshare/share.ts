import { ImageFormat, matchFont, Skia, TileMode, type SkCanvas, type SkFont } from '@shopify/react-native-skia'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { Platform, Share } from 'react-native'
import { colors } from '../ui/theme'
import { CARD_H, CARD_W, starPoints, wrapTitle, type CardText } from './card'

const family = Platform.select({ ios: 'Helvetica Neue', default: 'sans-serif' })
const font = (size: number, weight: 'normal' | 'bold' = 'bold'): SkFont =>
  matchFont({ fontFamily: family, fontSize: size, fontWeight: weight })

function centered(canvas: SkCanvas, text: string, y: number, f: SkFont, color: string) {
  const paint = Skia.Paint()
  paint.setColor(Skia.Color(color))
  canvas.drawText(text, (CARD_W - f.measureText(text).width) / 2, y, paint, f)
}

/** Image 9:16 du score (format story), en PNG. */
export function renderCard(c: CardText): Uint8Array {
  const surface = Skia.Surface.MakeOffscreen(CARD_W, CARD_H) ?? Skia.Surface.Make(CARD_W, CARD_H)
  if (!surface) throw new Error('no_surface')
  const canvas = surface.getCanvas()
  const bg = Skia.Paint()
  bg.setShader(Skia.Shader.MakeLinearGradient({ x: 0, y: 0 }, { x: CARD_W, y: CARD_H },
    [Skia.Color(colors.raised), Skia.Color(colors.highway)], null, TileMode.Clamp))
  canvas.drawRect(Skia.XYWHRect(0, 0, CARD_W, CARD_H), bg)

  centered(canvas, 'GHOST HANDS', 220, font(44), colors.accent)
  const lines = wrapTitle(c.title, 18)
  lines.forEach((l, i) => centered(canvas, l, 520 + i * 110, font(96), colors.strong))
  const y = 520 + lines.length * 110
  centered(canvas, c.mode.toUpperCase(), y + 20, font(46), colors.mute)

  for (let i = 0; i < 3; i++) {
    const b = Skia.PathBuilder.Make()
    starPoints(CARD_W / 2 + (i - 1) * 150, y + 220, 60).forEach(([px, py], k) => (k ? b.lineTo(px, py) : b.moveTo(px, py)))
    const path = b.close().build()
    const p = Skia.Paint()
    p.setColor(Skia.Color(i < c.stars ? colors.pro : colors.border))
    canvas.drawPath(path, p)
  }
  centered(canvas, c.score, y + 520, font(200), colors.strong)
  if (c.rank) centered(canvas, c.rank, y + 620, font(52, 'normal'), colors.free)

  centered(canvas, c.call, CARD_H - 300, font(56), colors.strong)
  centered(canvas, c.url.replace(/^https?:\/\//, ''), CARD_H - 210, font(40, 'normal'), colors.accent)
  surface.flush()
  return surface.makeImageSnapshot().encodeToBytes(ImageFormat.PNG, 100)
}

/** Partage l'image du score avec le lien du morceau ; sans partage de fichier possible, le texte seul. */
export async function shareScore(c: CardText, message: string): Promise<void> {
  if (await Sharing.isAvailableAsync()) {
    const file = new File(Paths.cache, 'ghosthands-score.png')
    if (file.exists) file.delete()
    file.create()
    file.write(renderCard(c))
    await Sharing.shareAsync(file.uri, { mimeType: 'image/png', dialogTitle: message, UTI: 'public.png' })
    return
  }
  await Share.share({ message })
}
