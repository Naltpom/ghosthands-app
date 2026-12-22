import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useSession } from '../../lib/session'
import { useT } from '../../lib/usePrefs'
import { myProfile } from '../../social/api'
import { useMyProfile } from '../../social/live'
import { UserProfile } from '../../social/ui/UserProfile'
import { Button } from '../../ui/Button'
import { ScreenTitle } from '../../ui/ScreenTitle'
import { colors } from '../../ui/theme'

/** Sa propre page publique, telle que les autres la voient. */
export default function MeTab() {
  const { t } = useT()
  const { user, ready } = useSession()
  const handle = useMyProfile()?.handle
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    setFailed(false)
    if (user && !handle) myProfile().then(p => setFailed(!p), () => setFailed(true))
  }, [user, handle])
  useFocusEffect(load)

  if (user && handle) return <UserProfile key={handle} handle={handle} tab />
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScreenTitle title={t('tabs.me')} />
      {ready && !user ? (
        <>
          <Text style={styles.sub}>{t('me.signedOut')}</Text>
          <Button label={t('common.signIn')} onPress={() => router.push('/welcome')} />
        </>
      ) : failed ? (
        <>
          <Text style={styles.sub}>{t('common.error')}</Text>
          <Button label={t('feed.retry')} kind="outline" onPress={load} />
        </>
      ) : <ActivityIndicator color={colors.accent} />}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 12, gap: 16 },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 22 },
})
