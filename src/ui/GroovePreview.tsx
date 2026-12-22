import { memo } from 'react'
import { StyleSheet, View } from 'react-native'
import { handOf } from '../instruments/compose'
import { isPitched, PITCHED } from '../instruments'
import { LANE_LIMB, stepsPerBar, type Draft } from '../lib/compose'
import type { Palette } from '../lib/palettes'
import { LANES } from '../lib/practice'
import { usePalette } from './palette'
import { colors } from './theme'

const MAX_BARS = 2
const MAX_PITCH_ROWS = 12

type Groove = Pick<Draft, 'beats_per_bar' | 'steps_per_beat' | 'bars' | 'notes' | 'instrument'>

/** Lignes de l'aperçu, de haut en bas : éléments de batterie, ou tranches de hauteur (aiguës en haut) pour un instrument. */
function rowsOf(g: Groove, steps: number, limbs: Palette['limbs']): { row: (lane: number) => number; count: number; color: (lane: number) => string } {
  if (!g.instrument || !isPitched(g.instrument)) {
    return { row: lane => lane, count: LANES.length, color: lane => limbs[LANE_LIMB[lane]] }
  }
  const model = PITCHED[g.instrument]
  const pitches = g.notes.filter(n => n[0] < steps).map(n => n[1])
  const hi = pitches.length ? Math.max(...pitches) : model.start + 11
  const lo = pitches.length ? Math.min(...pitches) : model.start
  const count = Math.min(MAX_PITCH_ROWS, hi - lo + 1)
  const span = Math.max(1, hi - lo)
  return {
    row: p => Math.round(((hi - p) / span) * (count - 1)),
    count,
    color: p => (handOf(model, p) ? limbs.RH : limbs.LH),
  }
}

/** Aperçu des deux premières mesures, le temps de gauche à droite. */
export const GroovePreview = memo(function GroovePreview({ g }: { g: Groove }) {
  const steps = Math.min(g.bars, MAX_BARS) * stepsPerBar(g)
  const { row, count, color } = rowsOf(g, steps, usePalette().limbs)
  const on = new Map<number, { v: number; c: string }>()
  for (const [s, lane, v] of g.notes) if (s < steps) on.set(row(lane) * steps + s, { v, c: color(lane) })
  return (
    <View style={styles.box} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {Array.from({ length: count }, (_, r) => (
        <View key={r} style={styles.row}>
          {Array.from({ length: steps }, (_, s) => {
            const hit = on.get(r * steps + s)
            return <View key={s} style={[styles.cell, s % g.steps_per_beat === 0 && styles.beat,
              hit && { backgroundColor: hit.c, opacity: 0.45 + (hit.v / 127) * 0.55 }]} />
          })}
        </View>
      ))}
    </View>
  )
})

const styles = StyleSheet.create({
  box: { gap: 3, padding: 12, borderRadius: 16, backgroundColor: colors.highway },
  row: { flexDirection: 'row', gap: 2 },
  cell: { flex: 1, height: 9, borderRadius: 3, backgroundColor: 'rgba(148,163,184,0.07)' },
  beat: { backgroundColor: 'rgba(148,163,184,0.14)' },
})
