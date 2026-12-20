import * as ImagePicker from 'expo-image-picker'
import { useState } from 'react'
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { ApiError } from '../lib/api'
import type { Key } from '../lib/i18n'
import { removeCompositionImage, setCompositionImage, type ImageSlot } from '../lib/compositions'
import { useT } from '../lib/usePrefs'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { colors } from '../ui/theme'
import { imageUri } from './Cover'

const SIZE = 96
const REASONS: Record<string, Key> = {
  too_many_images: 'image.error.tooMany', image_too_large: 'image.error.tooLarge', bad_image: 'image.error.bad', pro_required: 'image.error.pro',
}
const FRAMES: Record<ImageSlot, { w: number; aspect: [number, number] }> = { image: { w: SIZE, aspect: [1, 1] }, background: { w: 54, aspect: [9, 16] } }
const KEYS = {
  image: { label: 'image.label', add: 'image.add', hint: 'image.hint' },
  background: { label: 'background.label', add: 'background.add', hint: 'background.hint' },
} as const

interface Props { id: number; image: string | null; onChange: (image: string | null) => void; slot?: ImageSlot }

/** Image (carrée) ou photo de fond (verticale) d'une composition : choisie dans la galerie, recadrée par le système,
 * envoyée tout de suite. */
export function ImageField({ id, image, onChange, slot = 'image' }: Props) {
  const { t } = useT()
  const frame = FRAMES[slot]
  const keys = KEYS[slot]
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<Key | null>(null)
  const uri = imageUri(image)

  const act = async (task: () => Promise<string | null>) => {
    setBusy(true)
    setFailed(null)
    try { onChange(await task()) } catch (e) { setFailed(reasonOf(e)) } finally { setBusy(false) }
  }
  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: frame.aspect, quality: 0.85 })
    if (!r.canceled && r.assets[0]) await act(() => setCompositionImage(id, r.assets[0].uri, slot))
  }

  return (
    <View style={{ gap: 10 }}>
      <Text style={styles.label}>{t(keys.label)}</Text>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" accessibilityLabel={t(uri ? 'image.change' : keys.add)} disabled={busy}
          onPress={() => void pick()} style={[styles.frame, { width: frame.w }]}>
          {uri ? <Image source={{ uri }} style={{ width: frame.w, height: SIZE }} /> : <Icon name="image" size={28} color={colors.mute} />}
          {busy && <View style={styles.busy}><ActivityIndicator color={colors.accent} /></View>}
        </Pressable>
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={styles.hint}>{t(keys.hint)}</Text>
          <View style={styles.actions}>
            <Button label={t(uri ? 'image.change' : keys.add)} kind="chip" disabled={busy} onPress={() => void pick()} />
            {uri && <Button label={t('image.remove')} kind="chip" disabled={busy}
              onPress={() => void act(() => removeCompositionImage(id, slot).then(() => null))} />}
          </View>
        </View>
      </View>
      {failed && <Text style={styles.error} accessibilityRole="alert">{t(failed)}</Text>}
    </View>
  )
}

function reasonOf(e: unknown): Key {
  if (!(e instanceof ApiError)) return 'image.error.network'
  return REASONS[e.message] ?? 'image.error'
}

const styles = StyleSheet.create({
  label: { color: colors.mute, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  row: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  frame: { width: SIZE, height: SIZE, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  busy: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(6,9,20,0.5)' },
  hint: { color: colors.mute, fontSize: 13, lineHeight: 18 },
  actions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  error: { color: '#FCA5A5', fontSize: 14 },
})
