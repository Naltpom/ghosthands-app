import { StyleSheet, View } from 'react-native'
import type { InstrumentKey } from '../instruments'
import { styleOf, VISUAL_STYLES } from '../lib/prefs'
import { savePrefs, usePrefs, useT } from '../lib/usePrefs'
import { Button } from './Button'

/** Vue d'un instrument (3D, épuré, parcours) : le même réglage dans les préférences et sur la fiche d'entraînement. */
export function ViewPicker({ instrument }: { instrument: InstrumentKey }) {
  const prefs = usePrefs()
  const { t } = useT()
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {VISUAL_STYLES.map(v => (
        <Button key={v} label={t(`view.${v}`)} kind={styleOf(prefs, instrument) === v ? 'chipOn' : 'chip'} style={styles.chip}
          onPress={() => savePrefs({ styles: { ...prefs.styles, [instrument]: v } })} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: 8 }, chip: { flex: 1, paddingHorizontal: 8 } })
