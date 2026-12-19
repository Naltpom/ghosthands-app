import { router, Tabs } from 'expo-router'
import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { clearFavorites, loadFavorites } from '../../favorites/store'
import { useSession } from '../../lib/session'
import { canPlayAll } from '../../lib/access'
import { fetchNotes } from '../../lib/catalog'
import { syncOffline } from '../../offline/store'
import { useT } from '../../lib/usePrefs'
import { useInboxCount } from '../../social/useInboxCount'
import { Icon, type IconName } from '../../ui/Icon'
import { colors } from '../../ui/theme'

const icon = (name: IconName) => ({ focused }: { focused: boolean }) => <Icon name={name} size={24} color={focused ? colors.text : colors.mute} />

/** Morceaux, Favoris, Créer, Communauté, Messages ; Moi est l'avatar en haut à droite. Hors connexion, Favoris, Créer et
 * Messages ouvrent l'inscription. */
export default function TabsLayout() {
  const { t } = useT()
  const { user, entitlement } = useSession()
  const unread = useInboxCount()
  const insets = useSafeAreaInsets()
  const signedIn = !!user
  const playAll = canPlayAll(entitlement)

  useEffect(() => {
    if (signedIn) void loadFavorites().then(f => syncOffline(f.sheets, playAll, id => fetchNotes(id, playAll))).catch(() => {})
    else clearFavorites()
  }, [signedIn, playAll])

  const needsAccount = { tabPress: (e: { preventDefault: () => void }) => { if (!signedIn) { e.preventDefault(); router.push('/welcome') } } }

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
      <Tabs.Screen name="favorites" listeners={needsAccount} options={{ title: t('tabs.favorites'), tabBarIcon: icon('bookmark') }} />
      <Tabs.Screen name="create" listeners={{ tabPress: e => {
        if (!signedIn) { e.preventDefault(); router.push('/welcome') } else if (!entitlement.pro) router.push('/pro?why=create')
      } }} options={{
        title: t('tabs.create'),
        tabBarIcon: () => <View style={styles.create}><Icon name="plus" size={18} color={colors.bg} /></View>,
      }} />
      <Tabs.Screen name="community" options={{ title: t('tabs.community'), tabBarIcon: icon('heart') }} />
      <Tabs.Screen name="inbox" listeners={needsAccount} options={{
        title: t('tabs.inbox'), tabBarIcon: icon('chat'),
        tabBarBadge: unread ? (unread > 9 ? '9+' : unread) : undefined,
        tabBarBadgeStyle: styles.badge,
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
