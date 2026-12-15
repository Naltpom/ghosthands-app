import { router, Tabs } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSession } from '../../lib/session'
import { useT } from '../../lib/usePrefs'
import { useInboxCount } from '../../social/useInboxCount'
import { Icon, type IconName } from '../../ui/Icon'
import { colors } from '../../ui/theme'

const icon = (name: IconName) => ({ focused }: { focused: boolean }) => <Icon name={name} size={24} color={focused ? colors.text : colors.mute} />

/** Hors connexion : Morceaux, Communauté et Rejoindre ; connecté : Créer, Messages et Moi en plus. */
export default function TabsLayout() {
  const { t } = useT()
  const { user, entitlement } = useSession()
  const unread = useInboxCount()
  const insets = useSafeAreaInsets()
  const signedIn = !!user

  return (
    <Tabs screenOptions={{
      headerShown: false,
      sceneStyle: { backgroundColor: colors.bg },
      tabBarActiveTintColor: colors.text,
      tabBarInactiveTintColor: colors.mute,
      tabBarLabelStyle: styles.label,
      tabBarStyle: [styles.bar, { height: 64 + insets.bottom, paddingBottom: 8 + insets.bottom }],
    }}>
      <Tabs.Screen name="index" options={{ title: t('tabs.library'), tabBarIcon: icon('library') }} />
      <Tabs.Screen name="community" options={{ title: t('tabs.community'), tabBarIcon: icon('heart') }} />
      <Tabs.Screen name="create" listeners={{ tabPress: () => { if (!entitlement.pro) router.push('/pro?why=create') } }} options={{
        href: signedIn ? undefined : null,
        title: t('tabs.create'),
        tabBarIcon: () => <View style={styles.create}><Icon name="plus" size={18} color={colors.bg} /></View>,
      }} />
      <Tabs.Screen name="inbox" options={{
        href: signedIn ? undefined : null,
        title: t('tabs.inbox'), tabBarIcon: icon('chat'),
        tabBarBadge: unread ? (unread > 9 ? '9+' : unread) : undefined,
        tabBarBadgeStyle: styles.badge,
      }} />
      <Tabs.Screen name="me" options={{ href: signedIn ? undefined : null, title: t('tabs.me'), tabBarIcon: icon('user') }} />
      <Tabs.Screen name="join" listeners={{ tabPress: e => { e.preventDefault(); router.push('/welcome') } }} options={{
        href: signedIn ? null : undefined,
        title: t('tabs.join'),
        tabBarIcon: () => <View style={styles.create}><Icon name="user" size={18} color={colors.bg} /></View>,
      }} />
    </Tabs>
  )
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.bg, borderTopColor: colors.line, borderTopWidth: 1, paddingTop: 8, elevation: 0 },
  label: { fontSize: 11, fontWeight: '600' },
  create: { width: 44, height: 28, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  badge: { backgroundColor: colors.accent, color: colors.bg, fontSize: 11, fontWeight: '700' },
})
