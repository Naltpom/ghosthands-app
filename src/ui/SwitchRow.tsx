import { Pressable, StyleSheet, Switch, Text, View } from 'react-native'
import { colors } from './theme'

/** Ligne d'interrupteur entière touchable, lue comme un seul interrupteur par les lecteurs d'écran. */
export function SwitchRow({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityHint={hint} accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)} style={styles.row}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.label}>{label}</Text>
        {hint && <Text style={styles.hint}>{hint}</Text>}
      </View>
      <Switch value={value} onValueChange={onChange} importantForAccessibility="no-hide-descendants"
        trackColor={{ false: colors.border, true: colors.accent }} thumbColor={colors.strong} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8 },
  label: { color: colors.text, fontSize: 15, fontWeight: '600' },
  hint: { color: colors.mute, fontSize: 13 },
})
