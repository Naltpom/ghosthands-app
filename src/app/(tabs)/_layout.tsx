import { router, Tabs } from 'expo-router'
import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import { clearFavorites, loadFavorites } from '../../favorites/store'
import { useSession } from '../../lib/session'
import { canPlayAll } from '../../lib/access'
import { fetchNotes } from '../../lib/catalog'
import { clearSongs } from '../../lib/mySongs'
import { clearLive } from '../../social/live'
import { syncOffline } from '../../offline/store'
import { clearProgress } from '../../progress/store'
import { useT } from '../../lib/usePrefs'
import { Icon, type IconName } from '../../ui/Icon'
import { useTabBarSize } from '../../ui/tabBar'
import { colors } from '../../ui/theme'

const icon = (name: IconName) => ({ focused }: { focused: boolean }) => <Icon name={name} size={24} color={focused ? colors.text : colors.mute} />

/** Accueil, Morceaux, Créer, Feed, Moi (sa page publique) ; les réglages sont sous l'avatar en haut à droite, Messages l'icône à côté. */
export default function TabsLayout() {
  const { t } = useT()
  const { user, entitlement, ready } = useSession()
  const barSize = useTabBarSize()
  const signedIn = !!user
  const playAll = canPlayAll(entitlement)

  useEffect(() => {
    if (signedIn) void loadFavorites().then(f => syncOffline(f.sheets, playAll, id => fetchNotes(id, playAll))).catch(() => {})
  }, [signedIn, playAll])
  useEffect(() => { if (!signedIn) { clearFavorites(); clearProgress(); clearLive(); clearSongs() } }, [signedIn])

  const needAccount = (e: { preventDefault: () => void }) => {
    if (ready && !signedIn) { e.preventDefault(); router.push('/welcome') }
  }

  return (
    <Tabs screenOptions={{
      headerShown: false,
      sceneStyle: { backgroundColor: colors.bg },
      tabBarActiveTintColor: colors.text,
      tabBarInactiveTintColor: colors.mute,
      tabBarLabelStyle: styles.label,
      tabBarStyle: [styles.bar, barSize],
    }}>
      <Tabs.Screen name="index" options={{ title: t('tabs.home'), tabBarIcon: icon('home') }} />
      <Tabs.Screen name="library" options={{ title: t('tabs.library'), tabBarIcon: icon('library') }} />
      <Tabs.Screen name="create" listeners={{ tabPress: needAccount }} options={{
        title: t('tabs.create'),
        tabBarIcon: () => <View style={styles.create}><Icon name="plus" size={18} color={colors.bg} /></View>,
      }} />
      <Tabs.Screen name="community" options={{ title: t('tabs.community'), tabBarIcon: icon('heart') }} />
      <Tabs.Screen name="me" listeners={{ tabPress: needAccount }} options={{ title: t('tabs.me'), tabBarIcon: icon('user') }} />
    </Tabs>
  )
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.bg, borderTopColor: colors.line, borderTopWidth: 1, paddingTop: 8, elevation: 0 },
  label: { fontSize: 11, fontWeight: '600' },
  create: { width: 44, height: 28, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
})
