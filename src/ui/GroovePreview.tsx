import { memo } from 'react'
import { StyleSheet, View } from 'react-native'
import { LANE_LIMB, stepsPerBar, type Draft } from '../lib/compose'
import { LANES, LIMB_COLORS } from '../lib/practice'
import { colors } from './theme'

const MAX_BARS = 2

/** Aperçu des deux premières mesures : une ligne par élément, le temps de gauche à droite. */
export const GroovePreview = memo(function GroovePreview({ g }: { g: Pick<Draft, 'beats_per_bar' | 'steps_per_beat' | 'bars' | 'notes'> }) {
  const steps = Math.min(g.bars, MAX_BARS) * stepsPerBar(g)
  const on = new Map<number, number>()
  for (const [s, lane, v] of g.notes) if (s < steps) on.set(lane * steps + s, v)
  return (
    <View style={styles.box} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {LANES.map((key, lane) => (
        <View key={key} style={styles.row}>
          {Array.from({ length: steps }, (_, s) => {
            const v = on.get(lane * steps + s)
            return <View key={s} style={[styles.cell, s % g.steps_per_beat === 0 && styles.beat,
              v !== undefined && { backgroundColor: LIMB_COLORS[LANE_LIMB[lane]], opacity: 0.45 + (v / 127) * 0.55 }]} />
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
