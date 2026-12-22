import { Pressable, StyleSheet, Text, View } from 'react-native'
import { laneAlpha } from '../instruments/common/stage'
import { BACKDROPS, type BackdropPref } from '../lib/prefs'
import { useT } from '../lib/usePrefs'
import { usePalette } from './palette'
import { SongBackdrop } from './SongBackdrop'
import { colors } from './theme'

const NOTES = [{ lane: 1, top: 12 }, { lane: 3, top: 28 }, { lane: 0, top: 44 }, { lane: 2, top: 60 }]
const PREVIEW_SEED = 3

/** Choix du fond du morceau : chaque option est une miniature de l'écran telle qu'il sera. */
export function BackdropPicker({ value, onPick }: { value: BackdropPref; onPick: (b: BackdropPref) => void }) {
  const { t } = useT()
  const { lanes } = usePalette()
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {BACKDROPS.map(b => {
        const on = value === b
        const label = t(`settings.backdrop.${b}`)
        return (
          <Pressable key={b} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label}
            onPress={() => onPick(b)} style={({ pressed }) => [styles.option, pressed && { opacity: 0.75 }]}>
            <View style={[styles.screen, on && styles.on]}>
              {b !== 'off' && <SongBackdrop seed={PREVIEW_SEED} />}
              <View style={styles.stage}>
                <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.highway, opacity: laneAlpha(b) }]} />
                {NOTES.map(n => <View key={n.lane} style={[styles.note, { left: `${n.lane * 25 + 4}%`, top: n.top, backgroundColor: lanes[n.lane] }]} />)}
              </View>
              <View style={styles.play} />
            </View>
            <Text style={[styles.label, on && { color: colors.strong }]}>{label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  option: { flex: 1, gap: 8, alignItems: 'center' },
  screen: { alignSelf: 'stretch', height: 132, borderRadius: 16, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.bg,
    overflow: 'hidden', padding: 10, gap: 8, alignItems: 'center' },
  on: { borderColor: colors.accent },
  stage: { alignSelf: 'stretch', flex: 1, borderRadius: 10, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  note: { position: 'absolute', width: '17%', height: 7, borderRadius: 4 },
  play: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.accent },
  label: { color: colors.mute, fontSize: 13, fontWeight: '600', textAlign: 'center' },
})
