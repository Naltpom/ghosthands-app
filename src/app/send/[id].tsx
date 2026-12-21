import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, FlatList, StyleSheet, Text } from 'react-native'
import { Tap } from '../../ui/Tap'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useSession } from '../../lib/session'
import { useT } from '../../lib/usePrefs'
import { handleSocialError } from '../../social/act'
import { listFriends, sendMessage } from '../../social/api'
import type { Author } from '../../social/types'
import { BackButton } from '../../ui/BackButton'
import { colors } from '../../ui/theme'
import { notify } from '../../ui/dialog'

/** Envoie une publication à un ami, dans votre conversation. */
export default function SendToFriend() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t } = useT()
  const { user, signIn } = useSession()
  const [friends, setFriends] = useState<Author[] | null>(null)

  useEffect(() => {
    void (async () => {
      if (!user && !(await signIn())) { router.back(); return }
      listFriends().then(d => setFriends(d.friends), () => setFriends([]))
    })()
  }, [user, signIn])

  const send = (handle: string) => sendMessage(handle, '', Number(id)).then(
    () => { void notify(t('social.sent', { handle })); router.back() },
    e => { if (!handleSocialError(e)) void notify(t('common.error')) })

  return (
    <SafeAreaView style={styles.screen}>
      <BackButton />
      <Text style={styles.h1} accessibilityRole="header">{t('social.sendToFriend')}</Text>
      {!friends ? <ActivityIndicator color={colors.accent} /> : (
        <FlatList data={friends} keyExtractor={f => f.handle} contentContainerStyle={{ gap: 8 }}
          ListEmptyComponent={<Text style={styles.sub}>{t('social.noFriends')}</Text>}
          renderItem={({ item }) => (
            <Tap accessibilityRole="button" onPress={() => send(item.handle)} style={styles.row}>
              <Text style={styles.title}>@{item.handle}</Text>
              <Text style={styles.sub}>{item.display_name}</Text>
            </Tap>
          )} />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 16 },
  h1: { color: colors.strong, fontSize: 24, fontWeight: '700' },
  row: { minHeight: 56, justifyContent: 'center', padding: 12, borderRadius: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  title: { color: colors.text, fontSize: 15, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 13 },
})
