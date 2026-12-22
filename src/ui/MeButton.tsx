import { router } from 'expo-router'
import { Pressable, StyleSheet, Text } from 'react-native'
import { useSession } from '../lib/session'
import { RING_COLORS } from '../progress/rings'
import { useProgress } from '../progress/store'
import { useT } from '../lib/usePrefs'
import { useMyProfile } from '../social/live'
import { Icon } from './Icon'
import { colors, fonts } from './theme'

/** Avatar en haut à droite des onglets : ouvre les réglages, ou l'inscription hors connexion ; appui long d'un admin : mode admin. */
export function MeButton() {
  const { t } = useT()
  const { user, admin } = useSession()
  const profile = useMyProfile()
  const ring = useProgress()?.ring
  const initial = (user ? profile?.handle ?? user.name ?? user.email ?? '' : '').trim().slice(0, 1).toUpperCase()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t(user ? 'settings.title' : 'tabs.join')} hitSlop={6}
      onPress={() => router.push(user ? '/settings' : '/welcome')} onLongPress={admin ? () => router.push('/(admin)/reports') : undefined}
      accessibilityHint={admin ? t('admin.mode') : undefined} style={({ pressed }) => [styles.avatar, !!ring && { borderColor: RING_COLORS[ring], borderWidth: 2 }, pressed && { opacity: 0.75 }]}>
      {initial ? <Text style={styles.initial}>{initial}</Text> : <Icon name="user" size={20} color={colors.text} />}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.raised, borderWidth: 1, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center' },
  initial: { color: colors.text, fontSize: 17, fontFamily: fonts.title },
})
