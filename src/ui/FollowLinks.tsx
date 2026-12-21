import * as WebBrowser from 'expo-web-browser'
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { SITE_URL } from '../lib/config'
import { useT } from '../lib/usePrefs'
import { Icon, type IconName } from './Icon'
import { colors, fonts } from './theme'

const LINKS: { icon: IconName; label: string; url: string }[] = [
  { icon: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/ghosthands.music/' },
  { icon: 'tiktok', label: 'TikTok', url: 'https://www.tiktok.com/@ghosthands.music' },
  { icon: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@ghosthandsmusic' },
  { icon: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/profile.php?id=61597248713760' },
  { icon: 'threads', label: 'Threads', url: 'https://www.threads.com/@ghosthands.music' },
  { icon: 'globe', label: 'music.chapote.fr', url: SITE_URL },
]

/** Pages Ghost Hands : un réseau s'ouvre dans son app quand elle est installée, le site dans le navigateur intégré. */
export function FollowLinks() {
  const { t } = useT()
  const open = (url: string) => void (url === SITE_URL ? WebBrowser.openBrowserAsync(url) : Linking.openURL(url))
  return (
    <View style={{ gap: 12 }}>
      <Text style={styles.h2} accessibilityRole="header">{t('me.follow')}</Text>
      <View style={styles.links}>
        {LINKS.map(l => (
          <Pressable key={l.url} accessibilityRole="link" accessibilityLabel={l.label} onPress={() => open(l.url)}
            style={({ pressed }) => [styles.link, pressed && { backgroundColor: colors.raised }]}>
            <Icon name={l.icon} size={24} color={colors.text} />
          </Pressable>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  h2: { color: colors.strong, fontSize: 20, fontFamily: fonts.title },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  link: { flex: 1, maxWidth: 56, aspectRatio: 1, borderRadius: 16, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
})
