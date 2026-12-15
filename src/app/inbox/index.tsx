import { router, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useT } from '../../lib/usePrefs'
import { addFriend, inbox, listFriends, removeFriend, searchUsers } from '../../social/api'
import type { Author, Friends, Inbox } from '../../social/types'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { colors } from '../../ui/theme'

type Tab = 'chats' | 'friends'

/** Discussions et demandes de message, amis et demandes d'ami, recherche par @pseudo. */
export default function InboxScreen() {
  const { t } = useT()
  const [tab, setTab] = useState<Tab>('chats')
  const [box, setBox] = useState<Inbox | null>(null)
  const [friends, setFriends] = useState<Friends | null>(null)
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<Author[]>([])
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    const [b, f] = await Promise.all([inbox().catch(() => null), listFriends().catch(() => null)])
    setBox(b ?? { threads: [], unread: 0, requests: 0 })
    setFriends(f ?? { friends: [], incoming: [], outgoing: [] })
  }, [])
  useFocusEffect(useCallback(() => { void load() }, [load]))

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) { setFound([]); return }
    const timer = setTimeout(() => { searchUsers(q).then(setFound, () => setFound([])) }, 250)
    return () => clearTimeout(timer)
  }, [query])

  const answer = (handle: string, yes: boolean) => (yes ? addFriend(handle) : removeFriend(handle)).then(load, () => {})
  const person = (a: Author, right?: ReactNode) => (
    <Pressable key={a.handle} accessibilityRole="button" onPress={() => router.push(`/u/${a.handle}`)} style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>@{a.handle}</Text>
        <Text style={styles.sub}>{a.display_name}</Text>
      </View>
      {right}
    </Pressable>
  )

  return (
    <SafeAreaView style={styles.screen}>
      <BackButton />
      <Text style={styles.h1} accessibilityRole="header">{t('inbox.title')}</Text>
      <View style={styles.tabs}>
        <Button label={box?.requests ? `${t('inbox.messages')} · ${box.requests}` : t('inbox.messages')} kind={tab === 'chats' ? 'chipOn' : 'chip'} onPress={() => setTab('chats')} />
        <Button label={friends?.incoming.length ? `${t('inbox.friends')} · ${friends.incoming.length}` : t('inbox.friends')} kind={tab === 'friends' ? 'chipOn' : 'chip'} onPress={() => setTab('friends')} />
      </View>
      {!box || !friends ? <ActivityIndicator color={colors.accent} /> : tab === 'chats' ? (
        <FlatList data={box.threads} keyExtractor={x => x.with.handle} contentContainerStyle={{ gap: 8, paddingBottom: 24 }}
          refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.accent} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false) }} />}
          ListEmptyComponent={<Text style={styles.sub}>{t('inbox.empty')}</Text>}
          renderItem={({ item }) => (
            <Pressable accessibilityRole="button" onPress={() => router.push(`/inbox/${item.with.handle}`)} style={styles.row}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.title, item.unread && { color: colors.accent }]}>@{item.with.handle}</Text>
                <Text style={styles.sub} numberOfLines={1}>
                  {item.state === 'incoming' ? t('inbox.requestNote')
                    : item.last?.hidden ? t('inbox.hidden') : item.last?.body || (item.last?.submission_id ? t('inbox.song') : '')}
                </Text>
              </View>
              {(item.unread || item.state === 'incoming') && <View style={styles.dot} />}
            </Pressable>
          )} />
      ) : (
        <FlatList data={friends.friends} keyExtractor={a => a.handle} contentContainerStyle={{ gap: 8, paddingBottom: 24 }}
          ListHeaderComponent={
            <View style={{ gap: 8, marginBottom: 8 }}>
              <TextInput value={query} onChangeText={setQuery} placeholder={t('inbox.findHint')} placeholderTextColor={colors.mute}
                autoCapitalize="none" autoCorrect={false} style={styles.search} accessibilityLabel={t('inbox.findHint')} />
              {found.map(a => person(a))}
              {friends.incoming.length > 0 && <Text style={styles.label}>{t('inbox.incoming')}</Text>}
              {friends.incoming.map(a => person(a, (
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Button label={t('inbox.accept')} kind="chipOn" onPress={() => void answer(a.handle, true)} />
                  <Button label={t('inbox.decline')} kind="chip" onPress={() => void answer(a.handle, false)} />
                </View>
              )))}
              {friends.outgoing.length > 0 && <Text style={styles.label}>{t('inbox.outgoing')}</Text>}
              {friends.outgoing.map(a => person(a))}
              <Text style={styles.label}>{t('profile.friends')}</Text>
            </View>
          }
          ListEmptyComponent={<Text style={styles.sub}>{t('inbox.noFriends')}</Text>}
          renderItem={({ item }) => person(item)} />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 14 },
  h1: { color: colors.strong, fontSize: 28, fontWeight: '700' },
  tabs: { flexDirection: 'row', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, padding: 12, borderRadius: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  title: { color: colors.text, fontSize: 15, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 13 },
  label: { color: colors.mute, fontSize: 13, fontWeight: '600', marginTop: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
  search: { height: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, color: colors.text, paddingHorizontal: 14, fontSize: 15 },
})
