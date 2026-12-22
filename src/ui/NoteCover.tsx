import { memo } from 'react'
import { View } from 'react-native'
import type { CoverNote } from '../lib/cover'
import { LIMBS } from '../lib/practice'
import { usePalette } from './palette'
import { colors } from './theme'

/** Pochette « highway » : les notes tombent dans quatre couloirs aux couleurs des membres. En vues simples, pas en
 * Canvas Skia : une surface GPU par vignette finit par manquer dans les longues listes d'Android. */
export const NoteCover = memo(function NoteCover({ notes, width, height, radius = 10, noteHeight = 4, hitLine = false }: {
  notes: CoverNote[]; width: number; height: number; radius?: number; noteHeight?: number; hitLine?: boolean
}) {
  const { limbs } = usePalette()
  const lane = width / 4
  const pad = Math.max(2, lane * 0.1)
  return (
    <View style={{ width, height, borderRadius: radius, overflow: 'hidden', backgroundColor: colors.highway }} pointerEvents="none">
      {notes.map((n, i) => (
        <View key={i} style={{ position: 'absolute', left: n.lane * lane + pad, top: 2 + n.y * (height - noteHeight - 4), width: lane - pad * 2,
          height: noteHeight, borderRadius: noteHeight / 2, backgroundColor: limbs[LIMBS[n.lane]] }} />
      ))}
      {hitLine && <View style={{ position: 'absolute', left: 0, top: height * 0.8, width, height: 2, backgroundColor: colors.text, opacity: 0.85 }} />}
    </View>
  )
})
