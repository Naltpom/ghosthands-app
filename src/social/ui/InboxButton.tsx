import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSession } from '../../lib/session'
import { useT } from '../../lib/usePrefs'
import { Icon } from '../../ui/Icon'
import { colors } from '../../ui/theme'
import { inbox, listFriends } from '../api'

/** Accès aux messages et aux amis, avec le nombre de messages non lus et de demandes. */
export function InboxButton() {
  const { t } = useT()
  const { user, signIn } = useSession()
  const [count, setCount] = useState(0)

  useFocusEffect(useCallback(() => {
    if (!user) { setCount(0); return }
    Promise.all([inbox(), listFriends()])
      .then(([b, f]) => setCount(b.unread + b.requests + f.incoming.length), () => setCount(0))
  }, [user]))

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('inbox.open')} accessibilityValue={count ? { text: String(count) } : undefined}
      onPress={async () => { if (user || (await signIn())) router.push('/inbox') }}
      style={({ pressed }) => [styles.btn, pressed && { opacity: 0.75 }]}>
      <Icon name="chat" size={22} color={colors.text} />
      {count > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text></View>}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  btn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 2, right: 2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: colors.bg, fontSize: 11, fontWeight: '700' },
})
