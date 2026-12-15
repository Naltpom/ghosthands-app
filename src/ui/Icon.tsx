import { Canvas, Path } from '@shopify/react-native-skia'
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
  user: { d: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c1.4-3.3 4.2-5 7.5-5s6.1 1.7 7.5 5', stroke: true },
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 24, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  const { d, stroke } = PATHS[name]
  return (
    <Canvas style={{ width: size, height: size }} pointerEvents="none">
      <Path path={d} color={color} style={stroke ? 'stroke' : 'fill'} strokeWidth={2} strokeCap="round"
        transform={[{ scale: size / 24 }]} />
    </Canvas>
  )
}
