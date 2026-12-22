import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useSession } from '../../lib/session'
import { useT } from '../../lib/usePrefs'
import { handleSocialError } from '../act'
import { addFriend, getUser, removeFriend } from '../api'
import { useLivePosts } from '../live'
import type { Post, PublicProfile } from '../types'
import { openMoreMenu } from './more'
import { PostRow } from './PostRow'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { ScreenTitle } from '../../ui/ScreenTitle'
import { colors } from '../../ui/theme'
import { useStopOnBlur } from '../../listen/store'
import { notify } from '../../ui/dialog'

const NONE: Post[] = []
const TAB_EDGES = ['top'] as const

/** Profil public : morceaux publiés, amitié, message, signaler ou bloquer. `tab` : le sien, dans l'onglet Moi. */
export function UserProfile({ handle, tab = false }: { handle: string; tab?: boolean }) {
  const { t, lang } = useT()
  const { user, signIn } = useSession()
  const [p, setP] = useState<PublicProfile | null>(null)
  const [gone, setGone] = useState(false)
  useStopOnBlur()

  const load = useCallback(() => {
    setGone(false)
    return getUser(handle).then(setP, () => setGone(true))
  }, [handle])
  useFocusEffect(useCallback(() => { void load() }, [load, user]))

  const friend = async () => {
    if (!user && !(await signIn())) return
    if (!p) return
    try {
      const relation = await (p.relation === 'friends' || p.relation === 'outgoing' ? removeFriend : addFriend)(p.handle)
      setP(x => x && { ...x, relation })
      await load()
    } catch (e) { if (!handleSocialError(e)) void notify(t('common.error')) }
  }

  const latest = useLivePosts(p?.latest ?? NONE)
  const edges = tab ? TAB_EDGES : undefined
  if (!p) return (
    <SafeAreaView style={[styles.screen, tab && styles.tab]} edges={edges}>
      {tab ? <ScreenTitle title={t('tabs.me')} /> : <BackButton />}
      {gone ? (
        <>
          <Text style={styles.sub}>{t('common.error')}</Text>
          <Button label={t('feed.retry')} kind="outline" onPress={() => load()} />
        </>
      ) : <ActivityIndicator color={colors.accent} />}
    </SafeAreaView>
  )
  const friendLabel = { friends: 'profile.unfriend', incoming: 'profile.accept', outgoing: 'profile.requested', none: 'profile.addFriend' } as const
  return (
    <SafeAreaView style={[styles.screen, tab && styles.tab]} edges={edges}>
      {tab ? <ScreenTitle title={t('tabs.me')} /> : (
        <View style={styles.top}>
          <BackButton />
          {p.relation !== 'self' && (
            <Pressable accessibilityRole="button" accessibilityLabel={t('social.more')} hitSlop={10}
              onPress={() => openMoreMenu({ kind: 'profile', handle: p.handle }, () => router.back())}>
              <Icon name="more" size={24} color={colors.mute} />
            </Pressable>
          )}
        </View>
      )}
      <FlatList data={latest} keyExtractor={s => String(s.id)} contentContainerStyle={{ gap: 10, paddingBottom: 24 }}
        ListHeaderComponent={
          <View style={{ gap: 10, marginBottom: 8 }}>
            <Text style={styles.h1} accessibilityRole="header">{p.display_name}</Text>
            <Text style={styles.handle}>@{p.handle} · {t('profile.songs', { n: p.posts })}</Text>
            {p.creator && (
              <View style={styles.badge}>
                <Icon name="note" size={14} color={colors.pro} />
                <Text style={styles.badgeText}>{t('social.creator')}</Text>
              </View>
            )}
            {p.season_badge && (
              <Pressable accessibilityRole="link" onPress={() => router.push('/game/season')} style={styles.badge}>
                <Icon name="star" size={14} color={colors.pro} />
                <Text style={styles.badgeText}>{t('season.badge', { rank: p.season_badge.rank, mode: t(`game.level.${p.season_badge.level}`),
                  month: new Date(`${p.season_badge.month}-01T12:00:00`).toLocaleDateString(lang, { month: 'long' }) })}</Text>
              </Pressable>
            )}
            {!!p.bio && <Text style={styles.bio}>{p.bio}</Text>}
            {p.relation === 'self'
              ? <Button label={t('profile.edit')} kind="ghost" onPress={() => router.push('/profile')} />
              : (
                <View style={styles.actions}>
                  <Button label={t(friendLabel[p.relation ?? 'none'])} kind={p.relation === 'none' || p.relation === null ? 'primary' : 'chip'}
                    onPress={() => friend()} />
                  {(p.can_message || !user) && (
                    <Button label={t('profile.message')} kind="ghost" icon={<Icon name="chat" size={16} color={colors.text} />}
                      onPress={() => router.push(`/inbox/${p.handle}`)} />
                  )}
                </View>
              )}
          </View>
        }
        ListEmptyComponent={<Text style={styles.sub}>{t('profile.empty')}</Text>}
        renderItem={({ item }) => <PostRow post={item} />} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 12 },
  tab: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 0 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  h1: { color: colors.strong, fontSize: 28, fontWeight: '700' },
  handle: { color: colors.accent, fontSize: 15, fontWeight: '600' },
  bio: { color: colors.text, fontSize: 15, lineHeight: 21 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 32, paddingHorizontal: 12,
    borderRadius: 16, backgroundColor: colors.card },
  badgeText: { color: colors.pro, fontSize: 13, fontWeight: '700' },
  sub: { color: colors.mute, fontSize: 14 },
  actions: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
})
