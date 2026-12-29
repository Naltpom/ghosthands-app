import { router } from 'expo-router'
import { useState } from 'react'
import { Image, Pressable, ScrollView, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native'
import { DECORS } from '../game/slide/decors'
import type { Key } from '../lib/i18n'
import { setFeedBackdrop } from '../lib/compositions'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { imageUri } from '../listen/Cover'
import { Icon, type IconName } from '../ui/Icon'
import { SongBackdrop } from '../ui/SongBackdrop'
import { colors } from '../ui/theme'

const W = 84
const H = 128

interface Option { value: string | null; label: Key | string; thumb?: ImageSourcePropType; icon?: IconName; basic?: boolean }

/** Look du morceau dans le feed : automatique pour tous, choisi (décor de Glisse, style classique, sa photo) avec
 * Créateur. Les choix restent visibles sans l'offre, avec un cadenas qui mène à l'abonnement. */
export function LookPicker({ id, value, photo, onChange }: {
  id: number; value: string | null; photo: string | null; onChange: (backdrop: string | null) => void
}) {
  const { t } = useT()
  const { entitlement } = useSession()
  const creator = entitlement.pro
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const photoUri = imageUri(photo)

  const options: Option[] = [
    { value: null, label: 'look.auto', icon: 'slide' },
    ...DECORS.map(d => ({ value: d.key, label: `slide.decor.${d.key}`, thumb: d.thumb })),
    { value: 'basic', label: 'look.basic', basic: true },
    { value: 'photo', label: 'look.photo', thumb: photoUri ? { uri: photoUri } : undefined, icon: 'image' },
  ]

  const pick = async (o: Option) => {
    if (o.value !== null && !creator) { router.push('/pro?why=backdrop'); return }
    if (o.value === value || (o.value === 'photo' && !photoUri)) return
    setBusy(true)
    setFailed(false)
    try { onChange(await setFeedBackdrop(id, o.value)) } catch { setFailed(true) } finally { setBusy(false) }
  }

  return (
    <View style={{ gap: 10 }}>
      <Text style={styles.label}>{t('look.label')}</Text>
      <Text style={styles.hint}>{t(creator ? 'look.hintCreator' : 'look.hint')}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} accessibilityRole="radiogroup">
        {options.map(o => {
          const on = (creator ? value : null) === o.value
          const locked = o.value !== null && !creator
          const name = t(o.label as Key)
          return (
            <Pressable key={o.value ?? 'auto'} accessibilityRole="radio" disabled={busy}
              accessibilityState={{ checked: on, disabled: busy || (o.value === 'photo' && !photoUri) }}
              accessibilityLabel={locked ? `${name}, ${t('look.locked')}` : name}
              onPress={() => void pick(o)} style={({ pressed }) => [styles.card, on && styles.cardOn, pressed && { opacity: 0.8 }]}>
              <View style={styles.thumb}>
                {o.basic && <SongBackdrop seed={id} />}
                {o.thumb
                  ? <Image source={o.thumb} style={StyleSheet.absoluteFill} resizeMode="cover" fadeDuration={0} accessibilityIgnoresInvertColors />
                  : o.icon && <Icon name={o.icon} size={26} color={colors.mute} />}
                {locked && <View style={styles.lock}><Icon name="lock" size={14} color={colors.strong} /></View>}
              </View>
              <Text style={[styles.name, on && { color: colors.strong }]} numberOfLines={1}>{name}</Text>
            </Pressable>
          )
        })}
      </ScrollView>
      {creator && value === 'photo' && !photoUri && <Text style={styles.hint}>{t('look.noPhoto')}</Text>}
      {failed && <Text style={styles.error} accessibilityRole="alert">{t('look.error')}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  label: { color: colors.mute, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  hint: { color: colors.mute, fontSize: 13, lineHeight: 18 },
  row: { gap: 10, paddingRight: 4 },
  card: { width: W, borderRadius: 14, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.card, overflow: 'hidden' },
  cardOn: { borderColor: colors.accent, backgroundColor: colors.raised },
  thumb: { width: '100%', height: H, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  lock: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(13, 18, 32, 0.72)' },
  name: { color: colors.mute, fontSize: 12, fontWeight: '700', textAlign: 'center', paddingVertical: 8, paddingHorizontal: 6 },
  error: { color: '#FCA5A5', fontSize: 14 },
})
