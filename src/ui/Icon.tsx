import { PaintStyle, Skia, StrokeCap } from '@shopify/react-native-skia'
import { Image, PixelRatio, View } from 'react-native'
import { colors } from './theme'

const PATHS = {
  play: { d: 'M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z', stroke: false },
  pause: { d: 'M7 5h3.2v14H7zM13.8 5H17v14h-3.2z', stroke: false },
  chevron: { d: 'M6 15l6-6 6 6', stroke: true },
  sliders: { d: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', stroke: true },
  stop: { d: 'M7 7h10v10H7z', stroke: false },
  plus: { d: 'M12 5v14M5 12h14', stroke: true },
  undo: { d: 'M9 13L4 8l5-5M4 8h10a6 6 0 0 1 0 12h-3', stroke: true },
  redo: { d: 'M15 13l5-5-5-5M20 8H10a6 6 0 0 0 0 12h3', stroke: true },
  copy: { d: 'M9 9h10v10H9zM5 15V5h10', stroke: true },
  trash: { d: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', stroke: true },
  send: { d: 'M4 12l16-8-6 16-3-7z', stroke: true },
  close: { d: 'M6 6l12 12M18 6L6 18', stroke: true },
  up: { d: 'M12 19V5M5 12l7-7 7 7', stroke: true },
  share: { d: 'M12 15V3M7 8l5-5 5 5M5 13v6h14v-6', stroke: true },
  chat: { d: 'M4 5h16v11H10l-5 4v-4H4z', stroke: true },
  more: { d: 'M5 12h.01M12 12h.01M19 12h.01', stroke: true },
  lock: { d: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3', stroke: true },
  star: { d: 'M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z', stroke: true },
  camera: { d: 'M4 8h4l2-3h4l2 3h4v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', stroke: true },
  library: { d: 'M5 4v16M10 4v16M15 5l4 15', stroke: true },
  heart: { d: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z', stroke: true },
  heartFill: { d: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z', stroke: false },
  search: { d: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-3.5-3.5', stroke: true },
  video: { d: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM10 9l5 3-5 3z', stroke: true },
  users: { d: 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 19c1-3 3.5-5 6-5s5 2 6 5M17 11.5a2.5 2.5 0 1 0 0-5M15 14.5c2.5 0 4.5 1.5 5.5 4', stroke: true },
  next: { d: 'M9 5l7 7-7 7', stroke: true },
  flag: { d: 'M5 21V4M5 4h11l-2 4 2 4H5', stroke: true },
  block: { d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM5.6 5.6l12.8 12.8', stroke: true },
  check: { d: 'M5 12.5l4.5 4.5L19 7.5', stroke: true },
  expand: { d: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', stroke: true },
  shrink: { d: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5', stroke: true },
  batterie: { d: 'M4 10c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 10v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6M7 3l4 5M17 3l-4 5', stroke: true },
  piano: { d: 'M3 5h18v14H3zM7.5 5v8M12 5v14M16.5 5v8', stroke: true },
  guitare: { d: 'M19 3l2 2-6.5 6.5M13.5 9.5a4 4 0 0 0-5.5 0 3 3 0 0 0-.5 3.5A3.5 3.5 0 0 0 5 18.5a3.5 3.5 0 0 0 5.5 1 3 3 0 0 0 3.5-.5 4 4 0 0 0 0-5.5M9.5 14.5l1 1', stroke: true },
  violon: { d: 'M12 2v5M10 7h4c0 1.5-1 2-1 3.5s2 1 2 3-1 2-1 3.5 1 1.5 1 3h-6c0-1.5 1-2 1-3s-1-1.5-1-3.5 2-1.5 2-3-1-2-1-3.5zM4 21L20 9', stroke: true },
  gamepad: { d: 'M7 8h10a4.5 4.5 0 0 1 4.4 5.4l-.7 3.5a2.4 2.4 0 0 1-4.2 1.1L14.4 16H9.6l-2.1 2a2.4 2.4 0 0 1-4.2-1.1l-.7-3.5A4.5 4.5 0 0 1 7 8zM8 10.5v4M6 12.5h4M15.5 11.5h.01M17.5 13.5h.01', stroke: true },
  note: { d: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', stroke: true },
  mic: { d: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3', stroke: true },
  user: { d: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c1.4-3.3 4.2-5 7.5-5s6.1 1.7 7.5 5', stroke: true },
  image: { d: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9.5h.01', stroke: true },
  bookmark: { d: 'M6.5 3.5h11v17L12 16.5l-5.5 4z', stroke: true },
  bookmarkFill: { d: 'M6.5 3.5h11v17L12 16.5l-5.5 4z', stroke: false },
  gear: { d: 'M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 2.5V6M12 18v3.5M2.5 12H6M18 12h3.5M5.3 5.3l2.5 2.5M16.2 16.2l2.5 2.5M5.3 18.7l2.5-2.5M16.2 7.8l2.5-2.5', stroke: true },
  instagram: { d: 'M7.5 3h9A4.5 4.5 0 0 1 21 7.5v9a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.5 3zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17.3 6.7h.01', stroke: true },
  youtube: { d: 'M4.6 6.2C7 5.8 9.5 5.6 12 5.6s5 .2 7.4.6a2 2 0 0 1 1.7 1.7c.3 2.7.3 5.5 0 8.2a2 2 0 0 1-1.7 1.7c-2.4.4-4.9.6-7.4.6s-5-.2-7.4-.6a2 2 0 0 1-1.7-1.7c-.3-2.7-.3-5.5 0-8.2a2 2 0 0 1 1.7-1.7zM10.2 9.3v5.4l4.6-2.7z', stroke: true },
  tiktok: { d: 'M13.5 3.5v11.2a3.3 3.3 0 1 1-3.3-3.3M13.5 3.5c.4 2.6 2.3 4.5 5 4.8', stroke: true },
  facebook: { d: 'M14.5 3.5h-1.8A3.2 3.2 0 0 0 9.5 6.7v3.3H7v3.2h2.5v7.3h3.2v-7.3h2.4l.5-3.2h-2.9V7.4c0-.6.4-.9 1-.9h1.3z', stroke: true },
  threads: { d: 'M16.4 11.2c-.5-2.2-2.1-3.3-4.2-3.3-2.4 0-3.9 1.6-3.9 3.5 0 1.8 1.4 3.1 3.3 3.1 2.7 0 4.3-2 4.3-5.2 0-3.6-2.5-5.8-5.6-5.8C6.4 3.5 4 6.6 4 12s2.9 8.5 7.8 8.5c2.6 0 4.5-.9 5.8-2.5', stroke: true },
  globe: { d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.4 2.4 3.6 5.4 3.6 9s-1.2 6.6-3.6 9c-2.4-2.4-3.6-5.4-3.6-9S9.6 5.4 12 3z', stroke: true },
  bolt: { d: 'M13 2L4 14h7l-1 8 9-12h-7z', stroke: true },
  skull: { d: 'M12 3a7 7 0 0 0-4 12.7V19h8v-3.3A7 7 0 0 0 12 3zM9.5 11h.01M14.5 11h.01M10 19v2M14 19v2', stroke: true },
  slide: { d: 'M3 18.5h13.5a4.5 4.5 0 0 0 4.5-4.5v-2M4 13.5h12.5M4 9.5h9M7 13.5v5M14 13.5v5', stroke: true },
  portrait: { d: 'M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3zM11 18h2', stroke: true },
  landscape: { d: 'M3 8v8a1.5 1.5 0 0 0 1.5 1.5h15A1.5 1.5 0 0 0 21 16V8a1.5 1.5 0 0 0-1.5-1.5h-15A1.5 1.5 0 0 0 3 8zM18 11v2', stroke: true },
  timer: { d: 'M12 9v4l3 2M9 2h6M12 2v3M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', stroke: true },
  help: { d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.4M12 17h.01', stroke: true },
  hand: { d: 'M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V5.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-.6a6 6 0 0 1-4.8-2.4l-2.3-3.1a1.5 1.5 0 0 1 2.3-1.9L8 14.5', stroke: true },
  hold: { d: 'M4 12a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0zM9 12h11M20 9v6', stroke: true },
  home: { d: 'M4 11l8-7 8 7M6 9.5V20h4.5v-5.5h3V20H18V9.5', stroke: true },
  flame: { d: 'M12 3c1 3 4.5 5 4.5 9.5a4.5 4.5 0 0 1-9 0c0-2.2 1-3.5 2.2-4.5 0 2 1 3.2 2.3 3.2 0-3.5-1-5.5 0-8.2z', stroke: true },
  snow: { d: 'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5L12 6l2.5-1.5M9.5 19.5L12 18l2.5 1.5', stroke: true },
  speaker: { d: 'M4 9h4l5-4v14l-5-4H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11', stroke: true },
  speakerOff: { d: 'M4 9h4l5-4v14l-5-4H4zM16 9.5l5 5M21 9.5l-5 5', stroke: true },
  columns: { d: 'M4 5h4v14H4zM10 5h4v14h-4zM16 5h4v14h-4z', stroke: true },
  repeat: { d: 'M4 11V9a3 3 0 0 1 3-3h12M16 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3', stroke: true },
  retry: { d: 'M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4', stroke: true },
  logout: { d: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10', stroke: true },
  email: { d: 'M4 6h16v12H4zM4 7l8 6 8-6', stroke: true },
  google: { d: 'M20 12.2c0 4.6-3.2 7.8-8 7.8a8 8 0 1 1 5.4-13.9M20 12h-8', stroke: true },
  apple: { d: 'M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.9-.9-3.1-.8c-1.6 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.6s-2.4-1-2.4-3.7zM14.2 5.6c.6-.8 1.1-1.8 1-2.9-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.7-1.3z', stroke: false },
  starFill: { d: 'M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.2 1.3-6.6L2.5 9.3l6.6-.8z', stroke: false },
} as const

export type IconName = keyof typeof PATHS

const rendered = new Map<string, { uri: string } | null>()

/** Rendu une fois en blanc dans un PNG sur une surface CPU, teint à l'affichage : une Canvas Skia par icône épuise les
 * surfaces GPU d'Android dans les longues listes, et des icônes disparaissent au hasard. */
function iconSource(name: IconName, px: number): { uri: string } | null {
  const key = `${name}|${px}`
  if (rendered.has(key)) return rendered.get(key) ?? null
  const { d, stroke } = PATHS[name]
  const surface = Skia.Surface.Make(px, px)
  const path = Skia.Path.MakeFromSVGString(d)
  let source: { uri: string } | null = null
  if (surface && path) {
    const paint = Skia.Paint()
    paint.setAntiAlias(true)
    paint.setColor(Skia.Color('#FFFFFF'))
    paint.setStyle(stroke ? PaintStyle.Stroke : PaintStyle.Fill)
    paint.setStrokeWidth(2)
    paint.setStrokeCap(StrokeCap.Round)
    const canvas = surface.getCanvas()
    canvas.scale(px / 24, px / 24)
    canvas.drawPath(path, paint)
    surface.flush()
    source = { uri: `data:image/png;base64,${surface.makeImageSnapshot().encodeToBase64()}` }
  }
  rendered.set(key, source)
  return source
}

export function Icon({ name, size = 24, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  const source = iconSource(name, PixelRatio.getPixelSizeForLayoutSize(size))
  if (!source) return <View style={{ width: size, height: size }} />
  return <Image source={source} style={{ width: size, height: size, tintColor: color }} pointerEvents="none" fadeDuration={0} />
}
