import { Canvas, Rect, RoundedRect } from '@shopify/react-native-skia'
import { memo } from 'react'
import type { CoverNote } from '../lib/cover'
import { LIMB_COLORS, LIMBS } from '../lib/practice'
import { colors } from './theme'

const LANE_COLORS = LIMBS.map(l => LIMB_COLORS[l])

/** Pochette « highway » : les notes tombent dans quatre couloirs aux couleurs des membres. */
export const NoteCover = memo(function NoteCover({ notes, width, height, radius = 10, noteHeight = 4, hitLine = false }: {
  notes: CoverNote[]; width: number; height: number; radius?: number; noteHeight?: number; hitLine?: boolean
}) {
  const lane = width / 4
  const pad = Math.max(2, lane * 0.1)
  return (
    <Canvas style={{ width, height, borderRadius: radius, overflow: 'hidden', backgroundColor: colors.highway }} pointerEvents="none">
      {notes.map((n, i) => (
        <RoundedRect key={i} x={n.lane * lane + pad} y={2 + n.y * (height - noteHeight - 4)} width={lane - pad * 2} height={noteHeight}
          r={noteHeight / 2} color={LANE_COLORS[n.lane]} />
      ))}
      {hitLine && <Rect x={0} y={height * 0.8} width={width} height={2} color={colors.text} opacity={0.85} />}
    </Canvas>
  )
})
