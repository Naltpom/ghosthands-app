import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import { router } from 'expo-router'
import { useEffect } from 'react'
import { Platform } from 'react-native'
import { openAdmin } from '../admin/resume'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { inboxChanged } from '../social/useInboxCount'
import { saveToken } from './api'
import { routeOf } from './route'

const silent = (n: Notifications.Notification) => (n.request.content.data as { refresh?: unknown } | null)?.refresh === 'plan'

Notifications.setNotificationHandler({
  handleNotification: async n => {
    const show = !silent(n)
    return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false }
  },
})

async function register(lang: string): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', { name: 'Ghost Hands', importance: Notifications.AndroidImportance.HIGH })
  }
  let { status, canAskAgain } = await Notifications.getPermissionsAsync()
  if (status !== 'granted' && canAskAgain) status = (await Notifications.requestPermissionsAsync()).status
  if (status !== 'granted') return
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId })
  await saveToken(data, lang)
}

function open(response: Notifications.NotificationResponse | null): void {
  const url = routeOf(response?.notification.request.content.data)
  if (url === '/feedbacks') openAdmin(url)
  else if (url) router.push(url)
}

/** Une fois connecté : demande la permission, envoie le jeton Expo (et la langue des textes) ; un tap ouvre l'écran visé,
 * une notification silencieuse « abonnement changé » le fait relire. */
export function PushBridge() {
  const { user, reload } = useSession()
  const { lang } = useT()

  useEffect(() => {
    if (user) register(lang).catch(() => {})
  }, [user, lang])

  useEffect(() => {
    const sub = Notifications.addNotificationReceivedListener(n => { if (silent(n)) void reload(); else inboxChanged() })
    return () => sub.remove()
  }, [reload])

  useEffect(() => {
    Notifications.getLastNotificationResponseAsync().then(open, () => {})
    const sub = Notifications.addNotificationResponseReceivedListener(open)
    return () => sub.remove()
  }, [])

  return null
}
