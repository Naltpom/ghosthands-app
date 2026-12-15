import { router, Tabs } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSession } from '../../lib/session'
import { useT } from '../../lib/usePrefs'
import { useInboxCount } from '../../social/useInboxCount'
import { Icon, type IconName } from '../../ui/Icon'
import { colors } from '../../ui/theme'

const icon = (name: IconName) => ({ focused }: { focused: boolean }) => <Icon name={name} size={24} color={focused ? colors.text : colors.mute} />

/** Navigation principale : morceaux, communauté, création, messages, compte. */
export default function TabsLayout() {
  const { t } = useT()
  const { user, signIn } = useSession()
  const unread = useInboxCount()
  const insets = useSafeAreaInsets()
  const needsAccount = (href: '/inbox') => ({
    tabPress: (e: { preventDefault: () => void }) => {
      if (user) return
      e.preventDefault()
      void signIn().then(ok => { if (ok) router.navigate(href) })
    },
  })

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
      <Tabs.Screen name="create" options={{
        title: t('tabs.create'),
        tabBarIcon: () => <View style={styles.create}><Icon name="plus" size={18} color={colors.bg} /></View>,
      }} />
      <Tabs.Screen name="inbox" listeners={needsAccount('/inbox')} options={{
        title: t('tabs.inbox'), tabBarIcon: icon('chat'),
        tabBarBadge: unread ? (unread > 9 ? '9+' : unread) : undefined,
        tabBarBadgeStyle: styles.badge,
      }} />
      <Tabs.Screen name="me" options={{ title: t('tabs.me'), tabBarIcon: icon('user') }} />
    </Tabs>
  )
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.bg, borderTopColor: colors.line, borderTopWidth: 1, paddingTop: 8, elevation: 0 },
  label: { fontSize: 11, fontWeight: '600' },
  create: { width: 44, height: 28, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  badge: { backgroundColor: colors.accent, color: colors.bg, fontSize: 11, fontWeight: '700' },
})
