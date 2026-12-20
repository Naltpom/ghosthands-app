import { router } from 'expo-router'
import { Pressable, StyleSheet, Text } from 'react-native'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { useInboxCount } from '../social/useInboxCount'
import { Icon } from './Icon'
import { colors } from './theme'

/** Messages et amis, avec le nombre de non-lus ; hors connexion, ouvre l'inscription. */
export function MessagesButton({ bare = false }: { bare?: boolean }) {
  const { t } = useT()
  const { user } = useSession()
  const unread = useInboxCount()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={unread ? `${t('home.messages')}, ${unread}` : t('home.messages')}
      hitSlop={6} onPress={() => router.push(user ? '/inbox' : '/welcome')} style={({ pressed }) => [styles.button, bare && styles.bare, pressed && { opacity: 0.75 }]}>
      <Icon name="chat" size={22} color={bare ? colors.strong : colors.text} />
      {unread > 0 && <Text style={styles.badge}>{unread > 9 ? '9+' : unread}</Text>}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  bare: { width: 36, height: 40, backgroundColor: 'transparent' },
  badge: { position: 'absolute', top: 2, right: 0, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, overflow: 'hidden',
    backgroundColor: colors.accent, color: colors.bg, fontSize: 11, fontWeight: '700', textAlign: 'center', lineHeight: 18 },
})
