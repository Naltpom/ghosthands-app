import { router, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, Share, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { FeedAd } from '../ads/FeedAd'
import { isAdSlot, withAds, type FeedAdPlan } from '../ads/feed'
import { useFeedAds } from '../ads/useFeedAds'
import { setVote } from '../lib/compositions'
import { SITE_URL } from '../lib/config'
import { useSession } from '../lib/session'
import { chosenInstruments } from '../lib/prefs'
import { usePrefs, useT } from '../lib/usePrefs'
import { stop as stopListening } from '../listen/store'
import { touch, useLive } from '../social/live'
import { liveCards, touchOfCard } from '../social/liveModel'
import { Comments } from '../social/ui/Comments'
import { openMoreMenu } from '../social/ui/more'
import { install } from '../telemetry'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { MeButton } from '../ui/MeButton'
import { MessagesButton } from '../ui/MessagesButton'
import { colors } from '../ui/theme'
import { getFeed, getLikers, setSheetLike } from './api'
import { cardDecor, keepDecors } from './decorCache'
import { flushFeed, feedEvent } from './events'
import { FeedCard, type CardActions } from './FeedCard'
import { FeedSheet } from './FeedSheet'
import { DECOR_AHEAD, DECOR_BEHIND, isMounted, mergeCards, pageIndex, PRELOAD_FROM_END, withLike } from './logic'
import type { FeedCard as Card, FeedTab, Liker } from './types'

const TABS: { id: FeedTab; label: 'feed.forYou' | 'feed.friends' | 'feed.top' }[] = [
  { id: 'foryou', label: 'feed.forYou' }, { id: 'friends', label: 'feed.friends' }, { id: 'top', label: 'feed.top' },
]

interface TabState { cards: Card[]; more: boolean; loading: boolean; error: boolean }
const EMPTY: TabState = { cards: [], more: true, loading: false, error: false }

/** Onglet Community : le feed vertical. On glisse pour passer au morceau suivant, chaque geste nourrit « Pour toi ». */
export function FeedScreen() {
  const { t } = useT()
  const prefs = usePrefs()
  const insets = useSafeAreaInsets()
  const { user, signIn } = useSession()
  const [tab, setTab] = useState<FeedTab>('foryou')
  const [state, setState] = useState<Record<FeedTab, TabState>>({ foryou: EMPTY, friends: EMPTY, top: EMPTY })
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [active, setActive] = useState(0)
  const [focused, setFocused] = useState(false)
  const [sheet, setSheet] = useState<{ kind: 'comments' | 'likers' | 'more'; card: Card } | null>(null)
  const [likers, setLikers] = useState<Liker[] | null>(null)
  const shownAt = useRef(Date.now())
  const listened = useRef(new Set<string>())
  const stateRef = useRef(state)
  stateRef.current = state
  const live = useLive()
  const current = useMemo(() => ({ ...state[tab], cards: liveCards(state[tab].cards, live) }), [state, tab, live])
  const gen = useRef<Record<FeedTab, number>>({ foryou: 0, friends: 0, top: 0 })
  const [adPlan, setAdPlan] = useState<FeedAdPlan | null>(null)
  // Les pubs ne passent que dans « Pour toi », le fil qu'on fait défiler longtemps.
  const ads = useFeedAds(tab === 'foryou' ? adPlan : null, active, current.cards.length)
  const items = tab === 'foryou' ? withAds(current.cards, adPlan, new Set(ads.keys())) : current.cards
  const cardAt = (i: number) => { const x = items[i]; return x && !isAdSlot(x) ? x : undefined }
  const decorKeys = Array.from({ length: DECOR_BEHIND + DECOR_AHEAD + 1 }, (_, k) => cardAt(active - DECOR_BEHIND + k))
    .map(c => (c ? cardDecor(c) : null)).filter(d => d !== null)
  const decorSig = decorKeys.map(d => d.key).join(',')
  useEffect(() => { keepDecors(decorKeys) }, [decorSig])
  useEffect(() => () => keepDecors([]), [])

  const load = useCallback(async (which: FeedTab, reset = false) => {
    const s = stateRef.current[which]
    if (!reset && (s.loading || !s.more)) return
    const g = reset ? ++gen.current[which] : gen.current[which]
    setState(prev => ({ ...prev, [which]: { ...(reset ? EMPTY : prev[which]), loading: true, error: false } }))
    try {
      const page = await getFeed(which, reset ? [] : s.cards, await install(), chosenInstruments(prefs), prefs.level)
      if (g !== gen.current[which]) return
      setState(prev => ({ ...prev, [which]: { cards: mergeCards(reset ? [] : prev[which].cards, page.items), more: page.more,
        loading: false, error: false } }))
      if (page.ads !== undefined) setAdPlan(page.ads)
    } catch {
      if (g === gen.current[which]) setState(prev => ({ ...prev, [which]: { ...prev[which], loading: false, error: true } }))
    }
  }, [prefs.instrument, prefs.instruments, prefs.level])

  useEffect(() => { if (!state[tab].cards.length && state[tab].more) void load(tab) }, [tab])
  useEffect(() => {
    if (tab === 'friends') setActive(0)
    void load('friends', true)
  }, [user?.id, live.friends])
  // Compte ou goûts changés ailleurs dans l'app : le fil et ses j'aime repartent de zéro, au premier rendu près.
  const tastes = `${user?.id} ${chosenInstruments(prefs)} ${prefs.level}`
  const shownTastes = useRef(tastes)
  useEffect(() => {
    if (shownTastes.current === tastes) return
    shownTastes.current = tastes
    if (tab !== 'friends') setActive(0)
    void load('foryou', true)
    if (stateRef.current.top.cards.length) void load('top', true)
  }, [tastes, load])

  useFocusEffect(useCallback(() => {
    stopListening()
    setFocused(true)
    shownAt.current = Date.now()
    return () => { setFocused(false); void flushFeed() }
  }, []))

  const leave = (card: Card | undefined) => {
    if (card) feedEvent(card.key, 'view', Date.now() - shownAt.current)
    shownAt.current = Date.now()
  }

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = pageIndex(e.nativeEvent.contentOffset.y, size.h, items.length)
    if (next === active) return
    leave(cardAt(active))
    setActive(next)
    if (items.length - next <= PRELOAD_FROM_END) void load(tab)
  }

  const pickTab = (next: FeedTab) => {
    if (next === tab) return
    leave(cardAt(active))
    setTab(next)
    setActive(0)
  }

  const needAccount = async () => user != null || (await signIn())

  const actions: CardActions = {
    like: async (card, on) => {
      if (!(await needAccount())) return
      touch(card.key, touchOfCard(withLike(card, on)))
      if (on) feedEvent(card.key, 'like')
      try {
        const out = card.kind === 'sheet' ? await setSheetLike(card.id, on) : await setVote(card.id, on).then(g => ({ likes: g.votes, liked: g.voted }))
        touch(card.key, { likes: out.likes, liked: out.liked })
      } catch {
        touch(card.key, { likes: card.likes, liked: card.liked })
      }
    },
    likers: card => {
      setLikers(null)
      setSheet({ kind: 'likers', card })
      getLikers(card.key).then(d => setLikers(d.items), () => setLikers([]))
    },
    comments: card => setSheet({ kind: 'comments', card }),
    share: card => {
      feedEvent(card.key, 'share')
      const url = card.kind === 'sheet' && card.piece ? `${SITE_URL}/s/${card.piece}` : card.author ? `${SITE_URL}/u/${card.author.handle}` : SITE_URL
      void Share.share({ message: t('feed.shareMessage', { title: card.title, url }) }).catch(() => {})
    },
    more: card => setSheet({ kind: 'more', card }),
    learn: card => {
      feedEvent(card.key, 'learn')
      if (card.kind === 'sheet') router.push({ pathname: '/song/[id]', params: { id: String(card.id) } })
      else router.push(`/community/${card.id}`)
    },
    battle: card => {
      feedEvent(card.key, 'battle')
      router.push({ pathname: '/game/[id]', params: { id: String(card.id) } })
    },
    loop: card => {
      feedEvent(card.key, listened.current.has(card.key) ? 'replay' : 'done')
      listened.current.add(card.key)
    },
  }

  const notInterested = (card: Card) => {
    feedEvent(card.key, 'nope')
    setSheet(null)
    setState(prev => ({ ...prev, [tab]: { ...prev[tab], cards: prev[tab].cards.filter(c => c.key !== card.key) } }))
  }

  const empty = () => {
    if (current.loading) return <View style={styles.center}><ActivityIndicator color={colors.accent} /></View>
    if (current.error) return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>{t('feed.error')}</Text>
        <Button label={t('feed.retry')} kind="ghost" onPress={() => load(tab, true)} />
      </View>
    )
    if (tab === 'friends') return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>{t(user ? 'feed.emptyFriends' : 'feed.signInFriends')}</Text>
        <Button label={t('feed.findFriends')} kind="ghost" onPress={() => (user ? router.push('/inbox') : void signIn())} />
      </View>
    )
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>{t(tab === 'top' ? 'feed.emptyTop' : 'feed.empty')}</Text>
        <Button label={t('feed.create')} kind="ghost" onPress={() => router.push('/create')} />
      </View>
    )
  }

  const card = sheet?.card
  return (
    <View style={styles.screen} onLayout={e => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {size.h > 0 && (
        <FlatList key={tab} data={items} keyExtractor={c => c.key} pagingEnabled snapToInterval={size.h} decelerationRate="fast"
          showsVerticalScrollIndicator={false} windowSize={3} initialNumToRender={2} maxToRenderPerBatch={2}
          /* Une pub native montée hors écran puis détachée par le clipping n'est jamais liée par le SDK : ni média ni clic. */
          removeClippedSubviews={false}
          getItemLayout={(_, i) => ({ length: size.h, offset: size.h * i, index: i })} onMomentumScrollEnd={onScrollEnd}
          ListEmptyComponent={<View style={{ height: size.h }}>{empty()}</View>}
          ListFooterComponent={current.loading && current.cards.length ? <ActivityIndicator style={{ margin: 16 }} color={colors.accent} /> : undefined}
          renderItem={({ item, index }) => (!isMounted(index, active)
            ? <View style={{ width: size.w, height: size.h, backgroundColor: colors.bg }} />
            : isAdSlot(item)
              ? <FeedAd ad={ads.get(item.ad)!} width={size.w} height={size.h} topInset={insets.top} />
              : <FeedCard card={item} active={index === active} focused={focused && !sheet} width={size.w} height={size.h}
                topInset={insets.top} actions={actions} />)} />
      )}
      <View style={[styles.top, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <View style={styles.tabs}>
          {TABS.map(x => (
            <Pressable key={x.id} accessibilityRole="tab" accessibilityState={{ selected: tab === x.id }} onPress={() => pickTab(x.id)}
              hitSlop={6} style={styles.tab}>
              <Text style={[styles.tabText, tab === x.id && styles.tabOn]}>{t(x.label)}</Text>
              <View style={[styles.underline, tab === x.id && styles.underlineOn]} />
            </Pressable>
          ))}
        </View>
        <View style={styles.left}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('feed.browse')} hitSlop={4} onPress={() => router.push('/community/browse')}
            style={styles.search}>
            <Icon name="search" size={22} color={colors.strong} />
          </Pressable>
          <MessagesButton bare />
        </View>
        <View style={styles.me}><MeButton /></View>
      </View>

      <FeedSheet open={sheet?.kind === 'comments'} tall title={t('feed.comments')} onClose={() => setSheet(null)}>
        {card && (
          <Comments title={false} {...(card.kind === 'sheet' ? { sheetId: card.id } : { postId: card.id })}
            onCount={() => feedEvent(card.key, 'comment')} />
        )}
      </FeedSheet>
      <FeedSheet open={sheet?.kind === 'likers'} title={t('feed.likers')} onClose={() => setSheet(null)}>
        {likers === null ? <ActivityIndicator color={colors.accent} />
          : likers.length === 0 ? <Text style={styles.emptyText}>{t('feed.likersEmpty')}</Text>
            : likers.map(l => (
              <Pressable key={l.handle} accessibilityRole="link" style={styles.liker}
                onPress={() => { setSheet(null); router.push(`/u/${l.handle}`) }}>
                <View style={styles.avatar}><Text style={styles.avatarText}>{l.handle.slice(0, 1).toUpperCase()}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.likerName}>{l.display_name}</Text>
                  <Text style={styles.likerHandle}>@{l.handle}</Text>
                </View>
                {l.friend && <Text style={styles.friend}>{t('feed.friend')}</Text>}
              </Pressable>
            ))}
      </FeedSheet>
      <FeedSheet open={sheet?.kind === 'more'} title={card?.title ?? ''} onClose={() => setSheet(null)}>
        {card && (
          <View style={{ gap: 8 }}>
            <Button label={t('feed.notInterested')} kind="ghost" onPress={() => notInterested(card)} />
            {card.kind === 'post' && (
              <Button label={t('social.report')} kind="ghost" onPress={() => {
                setSheet(null)
                openMoreMenu({ kind: 'post', id: card.id, handle: card.author?.handle, image: !!card.image })
              }} />
            )}
          </View>
        )}
      </FeedSheet>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  tabs: { flexDirection: 'row', gap: 14 },
  tab: { alignItems: 'center', gap: 4, paddingVertical: 6 },
  tabText: { color: colors.mute, fontSize: 16, fontWeight: '600', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 4 },
  tabOn: { color: colors.strong },
  underline: { width: 22, height: 2, borderRadius: 1, backgroundColor: 'transparent' },
  underlineOn: { backgroundColor: colors.strong },
  me: { position: 'absolute', right: 16, bottom: 4 },
  left: { position: 'absolute', left: 8, bottom: 6, flexDirection: 'row' },
  search: { width: 36, height: 40, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 32 },
  emptyText: { color: colors.mute, fontSize: 15, lineHeight: 21, textAlign: 'center' },
  liker: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.strong, fontWeight: '700' },
  likerName: { color: colors.text, fontSize: 15, fontWeight: '600' },
  likerHandle: { color: colors.mute, fontSize: 13 },
  friend: { color: colors.accent, fontSize: 12, fontWeight: '600' },
})
