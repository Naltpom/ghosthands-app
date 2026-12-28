import { StyleSheet, Text, View } from 'react-native'
import { formatTime } from '../lib/practice'
import { useT } from '../lib/usePrefs'
import { Button } from '../ui/Button'
import { colors } from '../ui/theme'
import type { AB } from './loop'

/** Passage en boucle et bouton pour l'effacer ; sans passage, comment en choisir un. */
export function LoopStatus({ ab, onClear }: { ab: AB | null; onClear: () => void }) {
  const { t } = useT()
  return (
    <View style={styles.row}>
      <Text style={[styles.text, ab && styles.on]} accessibilityLiveRegion="polite">
        {ab ? t('loop.on', { a: formatTime(ab.a), b: formatTime(ab.b) }) : t('loop.hint')}
      </Text>
      {ab && <Button label={t('loop.clear')} kind="chip" onPress={onClear} />}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  text: { flex: 1, color: colors.mute, fontSize: 14, lineHeight: 20 },
  on: { color: colors.loop, fontWeight: '600' },
})
