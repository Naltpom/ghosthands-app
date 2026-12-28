import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Icon, type IconName } from './Icon'
import { colors } from './theme'

interface Props<T extends string> {
  tabs: { id: T; icon: IconName; label: string }[]
  current: T
  onPick: (id: T) => void
}

/** Onglets d'une feuille, icône et nom, à largeur égale. */
export function IconTabs<T extends string>({ tabs, current, onPick }: Props<T>) {
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {tabs.map(({ id, icon, label }) => {
        const on = id === current
        return (
          <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label} onPress={() => onPick(id)}
            style={({ pressed }) => [styles.tab, on && styles.on, pressed && styles.pressed]}>
            <Icon name={icon} size={20} color={on ? colors.strong : colors.mute} />
            <Text style={[styles.label, on && styles.labelOn]} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', padding: 4, borderRadius: 16, backgroundColor: colors.bg },
  tab: { flex: 1, minHeight: 52, paddingHorizontal: 2, gap: 3, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: colors.border },
  pressed: { opacity: 0.7 },
  label: { color: colors.mute, fontSize: 12, fontWeight: '600' },
  labelOn: { color: colors.strong },
})
