import { Linking, Pressable, StyleSheet, View } from 'react-native'
import type { Video } from '../lib/practice'
import { useT } from '../lib/usePrefs'
import { Icon } from '../ui/Icon'
import { colors } from '../ui/theme'

const BRANDS = { instagram: 'Instagram', youtube: 'YouTube', tiktok: 'TikTok' } as const

/** Icônes des posts de la vidéo ; le lien ouvre l'app du réseau quand elle est installée. */
export function VideoLinks({ videos }: { videos: Video[] | undefined }) {
  const { t } = useT()
  const shown = (videos ?? []).filter((v): v is Video & { platform: keyof typeof BRANDS } => v.platform in BRANDS)
  if (!shown.length) return null
  return (
    <View style={styles.row}>
      {shown.map(v => (
        <Pressable key={v.platform} accessibilityRole="link" accessibilityLabel={t('video.watch', { platform: BRANDS[v.platform] })}
          onPress={() => void Linking.openURL(v.url)} style={({ pressed }) => [styles.icon, pressed && { opacity: 0.7 }]}>
          <Icon name={v.platform} size={22} color={colors.text} />
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  icon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center' },
})
