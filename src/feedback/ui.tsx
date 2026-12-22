import { router } from 'expo-router'
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { Tap } from '../ui/Tap'
import { colors } from '../ui/theme'

const FIVE = [1, 2, 3, 4, 5]

export function StarPicker({ label, value, onChange }: { label: string; value?: number; onChange: (n: number) => void }) {
  const { t } = useT()
  return (
    <View style={styles.question}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.stars} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {FIVE.map(n => (
          <Tap key={n} accessibilityRole="radio" accessibilityState={{ checked: value === n }} accessibilityLabel={t('feedback.stars', { n })}
            onPress={() => onChange(n)} style={styles.star}>
            <Star on={n <= (value ?? 0)} size={34} />
          </Tap>
        ))}
      </View>
    </View>
  )
}

export function Stars({ value }: { value: number }) {
  const { t } = useT()
  return (
    <View style={styles.small} accessible accessibilityLabel={t('feedback.stars', { n: value })}>
      {FIVE.map(n => <Star key={n} on={n <= value} size={18} />)}
    </View>
  )
}

const Star = ({ on, size }: { on: boolean; size: number }) =>
  <Icon name={on ? 'starFill' : 'star'} size={size} color={on ? colors.streak : colors.mute} />

export function TextArea({ label, style, ...input }: TextInputProps & { label: string }) {
  return (
    <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={colors.mute} multiline maxLength={2000}
      style={[styles.area, style]} {...input} />
  )
}

/** Entrée du formulaire ; `song` (`s<id>` ou `p<id>`) part avec l'avis. */
export function useFeedback() {
  const { user, signIn } = useSession()
  return async (song?: string) => {
    if (user || await signIn()) router.push({ pathname: '/feedback', params: song ? { song } : {} })
  }
}

export function SongFeedback({ song }: { song: string }) {
  const { t } = useT()
  const open = useFeedback()
  return (
    <View style={styles.song}>
      <Text style={styles.hint}>{t('feedback.song')}</Text>
      <Button kind="chip" label={t('feedback.title')} onPress={() => open(song)} />
    </View>
  )
}

const styles = StyleSheet.create({
  question: { backgroundColor: colors.card, borderRadius: 18, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6, gap: 2 },
  label: { color: colors.text, fontSize: 16, fontWeight: '600' },
  stars: { flexDirection: 'row', justifyContent: 'space-between' },
  star: { width: 52, height: 48, alignItems: 'center', justifyContent: 'center' },
  small: { flexDirection: 'row' },
  area: { minHeight: 84, maxHeight: 200, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card,
    color: colors.strong, padding: 14, fontSize: 16, lineHeight: 22, textAlignVertical: 'top' },
  song: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  hint: { color: colors.mute, fontSize: 14 },
})
