import { Canvas, Path } from '@shopify/react-native-skia'
import { colors } from './theme'

const PATHS = {
  play: { d: 'M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z', stroke: false },
  pause: { d: 'M7 5h3.2v14H7zM13.8 5H17v14h-3.2z', stroke: false },
  chevron: { d: 'M6 15l6-6 6 6', stroke: true },
  sliders: { d: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', stroke: true },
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
