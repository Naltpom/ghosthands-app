import { router, useFocusEffect } from 'expo-router'
import { useCallback, useMemo, useState } from 'react'
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { pickInOrder } from '../favorites/model'
import { loadFavorites, useFavoriteIds } from '../favorites/store'
import { useRatingAsk } from '../feedback/useRatingAsk'
import { ChallengesList } from '../game/ChallengesList'
import { INSTRUMENTS, isInstrument } from '../instruments'
import { coverUri, fetchCatalog, type SheetSummary } from '../lib/catalog'
import { useSession } from '../lib/session'
import { usePrefs, useT } from '../lib/usePrefs'
import { imageUri } from '../listen/Cover'
import { useStopOnBlur } from '../listen/store'
import { refreshProgress, useProgress } from '../progress/store'
import { hallOfFame, listPosts } from '../social/api'
import { useLivePosts } from '../social/live'
import type { Post } from '../social/types'
import { MessagesButton } from '../ui/MessagesButton'
import { ScreenTitle } from '../ui/ScreenTitle'
import { SongThumb } from '../ui/SongThumb'
import { colors } from '../ui/theme'
import { newest, takeMoment } from './logic'
import { Shelf, thumb, type ShelfItem } from './Shelf'
import { TodayCard } from './TodayCard'

const SHELF = 8
const NONE: Post[] = []

interface Feed { catalog: SheetSummary[]; day: Post | null; failed: boolean }

const sheetItem = (s: SheetSummary, sub: string): ShelfItem =>
  ({ key: `s${s.id}`, title: s.title, sub, href: `/song/${s.id}`, thumb: thumb(s.id, s.instrument) })
const postItem = (p: Post): ShelfItem => ({ key: `p${p.id}`, title: p.title, sub: p.author ? `@${p.author.handle}` : p.credit_name,
  href: `/community/${p.id}`, thumb: thumb(p.id, p.instrument, imageUri(p.image)) })

/** Écran d'ouverture : la série du jour, reprendre, morceau du jour, défis, nouveautés et favoris. */
export function HomeScreen() {
  const { t } = useT()
  const { user } = useSession()
  const prefs = usePrefs()
  const progress = useProgress()
  const [feed, setFeed] = useState<Feed | null>(null)
  const [recentPosts, setPosts] = useState<Post[]>(NONE)
  const posts = useLivePosts(recentPosts)
  const { sheet: saved } = useFavoriteIds()
  const [refreshing, setRefreshing] = useState(false)
  useStopOnBlur()
  const instrument = isInstrument(prefs.instrument) ? prefs.instrument : 'batterie'

  const load = useCallback(async () => {
    const [catalog, hall] = await Promise.allSettled([
      fetchCatalog(), hallOfFame(0), user ? loadFavorites() : Promise.resolve(null),
    ])
    const ok = <T,>(r: PromiseSettledResult<T>) => (r.status === 'fulfilled' ? r.value : null)
    setFeed({ catalog: ok(catalog) ?? [], day: ok(hall)?.items[0] ?? null, failed: catalog.status === 'rejected' })
  }, [user])
  const loadPosts = useCallback(() => listPosts({ sort: 'new', instrument }).then(r => setPosts(r.items.slice(0, SHELF)), () => {}),
    [instrument])
  useFocusEffect(useCallback(() => { void load() }, [load]))
  useFocusEffect(useCallback(() => { void loadPosts() }, [loadPosts]))
  useFocusEffect(useCallback(() => { if (user) void refreshProgress() }, [user]))

  const moment = progress?.moment
  useFocusEffect(useCallback(() => { if (moment && takeMoment(moment.id)) router.push('/moment') }, [moment?.id]))
  useRatingAsk(progress)

  const label = useCallback((s: SheetSummary) => (isInstrument(s.instrument) ? t(INSTRUMENTS[s.instrument].label) : s.instrument_label), [t])
  const shelves = useMemo(() => {
    const catalog = feed?.catalog ?? []
    const byId = new Map(catalog.map(s => [s.id, s]))
    return {
      recent: (progress?.songs ?? []).slice(0, SHELF).flatMap(p => {
        const s = byId.get(p.sheet_id)
        return s ? [sheetItem(s, `${label(s)} · ${p.best_tempo} %`)] : []
      }),
      fresh: newest(catalog.filter(s => s.instrument === instrument), SHELF).map(s => sheetItem(s, s.composer ?? label(s))),
      saved: pickInOrder([...saved], catalog).slice(0, SHELF).map(s => sheetItem(s, label(s))),
      posts: posts.map(postItem),
    }
  }, [feed, saved, progress?.songs, posts, instrument, label])
  const day = feed?.day
  const gift = feed?.catalog.find(s => s.free_today)

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.accent}
          onRefresh={async () => { setRefreshing(true); await Promise.all([load(), loadPosts(), user ? refreshProgress() : null]); setRefreshing(false) }} />}>
        <ScreenTitle title={t('tabs.home')}><MessagesButton /></ScreenTitle>
        <TodayCard p={user ? progress : null} />
        <Shelf title={t('home.continue')} items={shelves.recent} />
        {day && (
          <Pressable accessibilityRole="button" onPress={() => router.push(`/community/${day.id}`)}
            style={({ pressed }) => [styles.day, pressed && { opacity: 0.85 }]}>
            <SongThumb id={day.id} instrument={day.instrument} uri={imageUri(day.image)} width={56} height={56} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.kicker}>{t('home.songOfDay')}</Text>
              <Text style={styles.dayTitle} numberOfLines={1}>{day.title}</Text>
              {!!day.author && <Text style={styles.kicker} numberOfLines={1}>{t('home.songOfDayBy', { handle: day.author.handle })}</Text>}
            </View>
          </Pressable>
        )}
        {gift && (
          <Pressable accessibilityRole="button" onPress={() => router.push(`/song/${gift.id}`)}
            style={({ pressed }) => [styles.day, pressed && { opacity: 0.85 }]}>
            <SongThumb id={gift.id} instrument={gift.instrument} uri={coverUri(gift.id)} width={56} height={56} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.kicker}>{t('home.freeToday')}</Text>
              <Text style={styles.dayTitle} numberOfLines={1}>{gift.title}</Text>
              <Text style={styles.kicker} numberOfLines={1}>{t('home.freeTodaySub')}</Text>
            </View>
          </Pressable>
        )}
        {!!user && <ChallengesList />}
        <Shelf title={t('home.newCommunity')} items={shelves.posts} all="/community/browse" />
        <Shelf title={t('home.newCatalog')} items={shelves.fresh} all="/library" />
        <Shelf title={t('home.saved')} items={shelves.saved} all="/saved" />
        {feed?.failed && <Text style={styles.kicker}>{t('home.error')}</Text>}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24, gap: 22 },
  day: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: colors.raised },
  kicker: { color: colors.mute, fontSize: 12 },
  dayTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
})
