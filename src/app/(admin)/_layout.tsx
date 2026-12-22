import { Tabs } from 'expo-router'
import { StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AdminGate, useTodo } from '../../admin/AdminGate'
import { useT } from '../../lib/usePrefs'
import { Icon, type IconName } from '../../ui/Icon'
import { colors } from '../../ui/theme'

const icon = (name: IconName) => ({ focused }: { focused: boolean }) => <Icon name={name} size={24} color={focused ? colors.text : colors.mute} />
const badge = (n?: number) => (n ? (n > 99 ? '99+' : n) : undefined)

function AdminTabs() {
  const { t } = useT()
  const { todo, refresh } = useTodo()
  const insets = useSafeAreaInsets()
  return (
    <Tabs screenListeners={{ tabPress: refresh }} screenOptions={{
      headerShown: false,
      sceneStyle: { backgroundColor: colors.bg },
      tabBarActiveTintColor: colors.text,
      tabBarInactiveTintColor: colors.mute,
      tabBarLabelStyle: styles.label,
      tabBarItemStyle: styles.item,
      tabBarBadgeStyle: styles.badge,
      tabBarStyle: [styles.bar, { height: 64 + insets.bottom, paddingBottom: 8 + insets.bottom }],
    }}>
      <Tabs.Screen name="reports" options={{ title: t('admin.tab.reports'), tabBarIcon: icon('flag'), tabBarBadge: badge(todo?.reports) }} />
      <Tabs.Screen name="checks" options={{ title: t('admin.tab.checks'), tabBarIcon: icon('check'),
        tabBarBadge: badge(todo ? todo.checks + todo.appeals : 0) }} />
      <Tabs.Screen name="feedbacks" options={{ title: t('admin.feedback'), tabBarIcon: icon('chat'), tabBarBadge: badge(todo?.feedback) }} />
      <Tabs.Screen name="activity" options={{ title: t('admin.activity'), tabBarIcon: icon('columns') }} />
      <Tabs.Screen name="members" options={{ title: t('admin.members'), tabBarIcon: icon('users') }} />
      <Tabs.Screen name="beta" options={{ title: t('admin.beta'), tabBarIcon: icon('bolt'), tabBarBadge: badge(todo?.beta) }} />
      <Tabs.Screen name="member/[id]" options={{ href: null }} />
    </Tabs>
  )
}

/** Mode admin : sa propre barre d'onglets, ouverte aux seuls admins de music (garde du Stack racine et de l'API). */
export default function AdminLayout() {
  return <AdminGate><AdminTabs /></AdminGate>
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.bg, borderTopColor: colors.danger, borderTopWidth: 1, paddingTop: 8, elevation: 0 },
  item: { padding: 0 },
  label: { fontSize: 10, fontWeight: '600' },
  badge: { backgroundColor: colors.danger, color: colors.bg, fontSize: 11, fontWeight: '700' },
})
