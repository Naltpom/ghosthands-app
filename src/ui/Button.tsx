import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native'
import { colors } from './theme'
import { useOnce } from './useOnce'

interface Props {
  label: string
  /** Une promesse rendue bloque le bouton jusqu'à sa fin. */
  onPress: () => unknown
  kind?: 'primary' | 'outline' | 'danger' | 'chip' | 'chipOn' | 'ghost'
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  icon?: ReactNode
  accessibilityLabel?: string
}

export function Button({ label, onPress, kind = 'primary', disabled: off, style, icon, accessibilityLabel }: Props) {
  const { busy, once } = useOnce()
  const disabled = off || busy
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ disabled, selected: kind === 'chipOn' }}
      disabled={disabled} onPress={once(onPress)}
      style={({ pressed }) => [styles.base, styles[kind], disabled && styles.disabled, pressed && styles.pressed, style]}>
      {icon}
      <Text style={[styles.text, styles[`${kind}Text`]]}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: { minHeight: 44, borderRadius: 999, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  primary: { backgroundColor: colors.primary, borderRadius: 28, minHeight: 56 },
  outline: { backgroundColor: colors.raised, borderWidth: 1, borderColor: colors.border, borderRadius: 28, minHeight: 56 },
  danger: { borderWidth: 1, borderColor: colors.danger, borderRadius: 28, minHeight: 52 },
  chip: { borderWidth: 1, borderColor: colors.border, minHeight: 40 },
  chipOn: { backgroundColor: colors.text, minHeight: 40 },
  ghost: { backgroundColor: colors.card, borderRadius: 14 },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.75 },
  text: { fontSize: 15, fontWeight: '600' },
  primaryText: { color: colors.bg, fontSize: 17, fontWeight: '600' },
  outlineText: { color: colors.text, fontSize: 16 },
  dangerText: { color: colors.danger, fontSize: 16 },
  chipText: { color: '#C9D2E5' },
  chipOnText: { color: colors.bg },
  ghostText: { color: colors.text },
})
