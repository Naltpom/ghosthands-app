import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native'
import { colors } from './theme'

export function Field({ label, hint, ...input }: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.mute} autoCapitalize="none" autoCorrect={false}
        style={styles.input} {...input} />
      {!!hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  label: { color: colors.mute, fontSize: 13, fontWeight: '600' },
  input: { height: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, color: colors.strong,
    paddingHorizontal: 14, fontSize: 16 },
  hint: { color: colors.mute, fontSize: 12 },
})
