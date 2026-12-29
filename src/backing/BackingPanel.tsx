import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { savePrefs, usePrefs, useT } from '../lib/usePrefs'
import { Icon } from '../ui/Icon'
import { Slider } from '../ui/Slider'
import { colors } from '../ui/theme'
import { BACKING_LABELS, setAll, setOne, volumeOf, VOLUME_STEP, type BackingKey, type Mix } from './model'

interface Props {
  /** Instruments qui accompagnent ce morceau. */
  keys: BackingKey[]
  /** Volumes pendant le glissement, à faire entendre aussitôt ; au lâcher, ils sont gardés dans les préférences. */
  onPreview: (mix: Mix) => void
}

/** Volume de l'accompagnement : un curseur pour tous, puis un par instrument. */
export function BackingPanel({ keys, onPreview }: Props) {
  const { t } = useT()
  const prefs = usePrefs()
  const saved: Mix = { backing: prefs.backing, mix: prefs.mix }
  const [draft, setDraft] = useState<Mix | null>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => setDraft(null), [prefs.backing, prefs.mix])
  if (!keys.length) return <Text style={styles.none}>{t('backing.none')}</Text>

  const shown = draft ?? saved
  const only = keys.length === 1 ? keys[0] : null
  const line = (name: string, value: number, change: (v: number) => Mix, small = false) => (
    <View style={styles.line}>
      <View style={styles.head}>
        <Text style={small ? styles.name : styles.title}>{name}</Text>
        <Text style={styles.value}>{value ? `${value}%` : t('backing.muted')}</Text>
      </View>
      <Slider label={t('backing.volume', { name })} value={value} min={0} max={100} step={VOLUME_STEP}
        onPreview={v => { setDraft(change(v)); onPreview(change(v)) }} onChange={v => savePrefs(change(v))} />
    </View>
  )

  return (
    <View>
      {only ? line(t(BACKING_LABELS[only]), volumeOf(shown, only), v => setOne(saved, only, v))
        : line(t('backing.title'), shown.backing, v => setAll(saved, v))}
      {!only && (
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(o => !o)}
          style={({ pressed }) => [styles.more, pressed && { opacity: 0.7 }]}>
          <Text style={styles.moreText}>{t('backing.each')}</Text>
          <View style={!open && styles.down}><Icon name="chevron" size={18} color={colors.accent} /></View>
        </Pressable>
      )}
      {open && !only && keys.map(k => (
        <View key={k}>{line(t(BACKING_LABELS[k]), volumeOf(shown, k), v => setOne(saved, k, v), true)}</View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  none: { color: colors.mute, fontSize: 13 },
  line: { gap: 2, paddingVertical: 4 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: colors.text, fontSize: 15, fontWeight: '600' },
  name: { color: colors.text, fontSize: 14 },
  value: { color: colors.mute, fontSize: 13, fontVariant: ['tabular-nums'] },
  more: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  moreText: { color: colors.accent, fontSize: 14, fontWeight: '600' },
  down: { transform: [{ rotate: '180deg' }] },
})
