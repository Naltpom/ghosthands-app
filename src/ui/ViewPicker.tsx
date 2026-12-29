import { StyleSheet, Text, View } from 'react-native'
import type { InstrumentKey } from '../instruments'
import { styleOf, VIOLIN_LABELS, VISUAL_STYLES } from '../lib/prefs'
import { savePrefs, usePrefs, useT } from '../lib/usePrefs'
import { Button } from './Button'
import { colors } from './theme'

/** Vue d'un instrument (3D, épuré, parcours) et, au violon, ce qui est écrit sur les notes : le même réglage dans les
 * préférences et sur la fiche d'entraînement. */
export function ViewPicker({ instrument }: { instrument: InstrumentKey }) {
  const prefs = usePrefs()
  const { t } = useT()
  return (
    <View style={styles.group}>
      <View style={styles.row} accessibilityRole="radiogroup">
        {VISUAL_STYLES.map(v => (
          <Button key={v} label={t(`view.${v}`)} kind={styleOf(prefs, instrument) === v ? 'chipOn' : 'chip'} style={styles.chip}
            onPress={() => savePrefs({ styles: { ...prefs.styles, [instrument]: v } })} />
        ))}
      </View>
      {instrument === 'violon' && (
        <>
          <Text style={styles.label}>{t('violinLabels.title')}</Text>
          <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={t('violinLabels.title')}>
            {VIOLIN_LABELS.map(v => (
              <Button key={v} label={t(`violinLabels.${v}`)} kind={prefs.violinLabels === v ? 'chipOn' : 'chip'} style={styles.chip}
                onPress={() => savePrefs({ violinLabels: v })} />
            ))}
          </View>
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  row: { flexDirection: 'row', gap: 8 },
  chip: { flex: 1, paddingHorizontal: 8 },
  label: { color: colors.mute, fontSize: 13 },
})
