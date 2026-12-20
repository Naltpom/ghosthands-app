import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { INSTRUMENTS, isInstrument } from '../instruments'
import { useT } from '../lib/usePrefs'
import { Icon, type IconName } from '../ui/Icon'
import { colors } from '../ui/theme'

interface Props {
  instruments: string[]
  current: number
  onPick: (i: number) => void
  /** Boutons ronds en fin de rangée (accompagnement, vue orchestre, ajout de piste…). */
  actions?: { icon: IconName; label: string; on?: boolean; onPress: () => void }[]
}

/** Une pastille par piste, celle qu'on joue (ou qu'on écrit) en avant. */
export function TrackPills({ instruments, current, onPick, actions = [] }: Props) {
  const { t } = useT()
  return (
    <View style={styles.row}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills} style={{ flex: 1 }}
        accessibilityRole="tablist" accessibilityLabel={t('orchestra.tracks')}>
        {instruments.map((key, i) => {
          const on = i === current
          const name = isInstrument(key) ? t(INSTRUMENTS[key].label) : key
          return (
            <Pressable key={`${key}-${i}`} accessibilityRole="tab" accessibilityState={{ selected: on }}
              accessibilityLabel={t('orchestra.track', { n: i + 1, name })} onPress={() => onPick(i)}
              style={({ pressed }) => [styles.pill, on && styles.on, pressed && styles.pressed]}>
              {isInstrument(key) && <Icon name={key} size={18} color={on ? colors.bg : colors.text} />}
              <Text style={[styles.text, on && styles.onText]} numberOfLines={1}>{name}</Text>
            </Pressable>
          )
        })}
      </ScrollView>
      {actions.map(a => (
        <Pressable key={a.icon} accessibilityRole="button" accessibilityLabel={a.label} accessibilityState={a.on === undefined ? undefined : { selected: a.on }}
          onPress={a.onPress} hitSlop={4} style={({ pressed }) => [styles.round, a.on && styles.roundOn, pressed && styles.pressed]}>
          <Icon name={a.icon} size={20} color={a.on ? colors.accent : colors.text} />
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pills: { gap: 8, alignItems: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 999,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  on: { backgroundColor: colors.text, borderColor: colors.text },
  text: { color: colors.text, fontSize: 14, fontWeight: '600' },
  onText: { color: colors.bg },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  roundOn: { borderWidth: 1, borderColor: colors.accent },
  pressed: { opacity: 0.7 },
})
