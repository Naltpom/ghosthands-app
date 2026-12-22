import { router, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { Tap } from '../../ui/Tap'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFavoriteIds } from '../../favorites/store'
import { INSTRUMENTS, isInstrument } from '../../instruments'
import { fetchCatalog, rememberCovers } from '../../lib/catalog'
import { useSession } from '../../lib/session'
import { savePrefs, usePrefs, useT } from '../../lib/usePrefs'
import { fetchLibrary, type LibraryItem } from '../../library/api'
import { activeCount, filterOffline, NO_FILTERS, toggleLevel, type Filters } from '../../library/filters'
import { FiltersSheet } from '../../library/FiltersSheet'
import { levelKey } from '../../listen/Difficulty'
import { useStopOnBlur } from '../../listen/store'
import { PostRow } from '../../social/ui/PostRow'
import { useLive } from '../../social/live'
import { livePosts } from '../../social/liveModel'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { OfferPill } from '../../ui/OfferPill'
import { ScreenTitle } from '../../ui/ScreenTitle'
import { SongRow } from '../../ui/SongRow'
import { colors } from '../../ui/theme'

type Chip = { key: string; label: string; patch: Partial<Filters> }

export default function Library() {
  const { user, entitlement, signIn } = useSession()
  const { t } = useT()
  const prefs = usePrefs()
  const live = useLive()
  const favorites = useFavoriteIds()
  const [filters, setFilters] = useState<Filters>(() => ({ ...NO_FILTERS, instrument: isInstrument(prefs.instrument) ? prefs.instrument : null }))
  const [text, setText] = useState('')
  const [q, setQ] = useState('')
  const [items, setItems] = useState<LibraryItem[] | null>(null)
  const [next, setNext] = useState<number | null>(null)
  const [total, setTotal] = useState<number | null>(null)
  const [offline, setOffline] = useState(false)
  const [error, setError] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [sheet, setSheet] = useState(false)
  const gen = useRef(0)
  const paging = useRef(false)
  useStopOnBlur()

  useEffect(() => {
    const id = setTimeout(() => setQ(text), 300)
    return () => clearTimeout(id)
  }, [text])

  const load = async (offset: number) => {
    if (offset > 0 && paging.current) return
    const g = offset === 0 ? ++gen.current : gen.current
    paging.current = offset > 0
    try {
      const page = await fetchLibrary(filters, q, offset)
      if (g !== gen.current) return
      rememberCovers(page.items.filter(i => i.kind === 'sheet'))
      setItems(prev => (offset === 0 ? page.items : [...(prev ?? []), ...page.items]))
      setNext(page.next_offset)
      if (offset === 0) setTotal(page.total ?? null)
      setOffline(false)
      setError(false)
    } catch {
      if (offset > 0 || g !== gen.current) return
      const saved = await fetchCatalog().catch(() => null)
      if (g !== gen.current) return
      const found = saved ? filterOffline(saved, filters, q) : []
      setItems(found.map(s => ({ kind: 'sheet', ...s })))
      setTotal(found.length)
      setNext(null)
      setOffline(!!saved)
      setError(!saved)
    } finally {
      if (offset > 0) paging.current = false
    }
  }

  const { posted } = live
  useEffect(() => { void load(0) }, [filters, q, user?.id, entitlement.plan, posted])
  // Un signet posé depuis la fiche d'un morceau : la liste des favoris se relit au retour.
  useFocusEffect(useCallback(() => { if (filters.saved) void load(0) }, [filters]))
  useEffect(() => {
    const { instrument } = prefs
    if (isInstrument(instrument)) setFilters(f => (f.instrument === instrument ? f : { ...f, instrument }))
  }, [prefs.instrument])

  const change = (f: Filters) => {
    if (f.instrument && f.instrument !== filters.instrument) savePrefs({ instrument: f.instrument })
    setFilters(f)
  }
  const shown = useMemo(() => (items ?? []).flatMap((i): LibraryItem[] => {
    if (filters.saved && !favorites[i.kind].has(i.id)) return []
    return i.kind === 'sheet' ? [i] : livePosts([i], live).map(p => ({ ...p, kind: 'post' }))
  }), [items, live, favorites, filters.saved])

  const chips: Chip[] = [
    ...(filters.instrument ? [{ key: 'i', label: t(INSTRUMENTS[filters.instrument].label), patch: { instrument: null } }] : []),
    ...(filters.source !== 'all' ? [{ key: 's', label: t(`library.source.${filters.source}`), patch: { source: 'all' as const } }] : []),
    ...filters.levels.map(l => ({ key: `l${l}`, label: t(levelKey(l)), patch: { levels: toggleLevel(filters.levels, l) } })),
    ...(filters.tempo ? [{ key: 't', label: t(`library.tempo.${filters.tempo}`), patch: { tempo: null } }] : []),
    ...(filters.style ? [{ key: 'y', label: t(`style.${filters.style}`), patch: { style: null } }] : []),
    ...(filters.sort !== 'new' ? [{ key: 'o', label: t(`library.sort.${filters.sort}`), patch: { sort: 'new' as const } }] : []),
    ...(filters.saved ? [{ key: 'f', label: t('library.saved'), patch: { saved: false } }] : []),
  ]
  const count = activeCount(filters)

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FlatList data={shown} keyExtractor={i => `${i.kind}:${i.id}`} contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled" onEndReachedThreshold={0.4} onEndReached={() => { if (next !== null) void load(next) }}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.accent}
          onRefresh={async () => { setRefreshing(true); await load(0); setRefreshing(false) }} />}
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            <ScreenTitle title={t('tabs.library')}>
              {entitlement.plan
                ? <Text style={styles.pro} onPress={() => router.push('/pro')}>{t(`tier.badge.${entitlement.plan}`)}</Text>
                : <Button label={t('common.goPro')} kind="chipOn" style={styles.goPro} onPress={() => router.push('/pro')} />}
            </ScreenTitle>
            <OfferPill />
            <View style={styles.searchRow}>
              <View style={styles.search}>
                <Icon name="search" size={18} color={colors.mute} />
                <TextInput value={text} onChangeText={setText} placeholder={t('catalog.searchHint')} placeholderTextColor={colors.mute}
                  accessibilityLabel={t('catalog.search')} style={styles.searchInput} autoCorrect={false} returnKeyType="search" />
              </View>
              <Tap accessibilityRole="button" accessibilityLabel={count ? t('library.filtersN', { n: count }) : t('library.filters')}
                onPress={() => setSheet(true)} style={({ pressed }) => [styles.filterButton, pressed && { opacity: 0.8 }]}>
                <Icon name="sliders" size={20} color={colors.text} />
                {count > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{count}</Text></View>}
              </Tap>
            </View>
            {chips.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll} contentContainerStyle={styles.chips}>
                {chips.map(c => (
                  <Tap key={c.key} accessibilityRole="button" accessibilityLabel={t('library.remove', { name: c.label })}
                    onPress={() => change({ ...filters, ...c.patch })} style={styles.chip}>
                    <Text style={styles.chipText}>{c.label}</Text>
                    <Icon name="close" size={14} color={colors.mute} />
                  </Tap>
                ))}
                {chips.length > 1 && (
                  <Tap accessibilityRole="button" onPress={() => change(NO_FILTERS)} style={styles.chip}>
                    <Text style={styles.chipText}>{t('library.clearAll')}</Text>
                  </Tap>
                )}
              </ScrollView>
            )}
            {offline && <Text style={styles.sub}>{t('library.offline')}</Text>}
          </View>
        }
        ListEmptyComponent={items ? <Text style={styles.empty}>{t(error ? 'catalog.error' : 'catalog.empty')}</Text>
          : <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />}
        ListFooterComponent={next !== null && items?.length ? <ActivityIndicator color={colors.accent} style={{ marginVertical: 16 }} />
          : !user ? (
            <Tap accessibilityRole="button" onPress={() => signIn()} style={styles.signIn}>
              <Text style={styles.signInText}>{t('catalog.signIn')}</Text>
            </Tap>
          ) : undefined}
        renderItem={({ item }) => (item.kind === 'sheet'
          ? <SongRow sheet={item} />
          : <PostRow post={item} />)} />
      <FiltersSheet open={sheet} filters={filters} signedIn={!!user} total={total} onChange={change} onClose={() => setSheet(false)} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  list: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24, gap: 8 },
  goPro: { backgroundColor: colors.pro, minHeight: 36 },
  pro: { color: colors.pro, fontWeight: '700', letterSpacing: 1 },
  searchRow: { flexDirection: 'row', gap: 8 },
  search: { flex: 1, height: 44, borderRadius: 12, backgroundColor: colors.card, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 },
  searchInput: { flex: 1, color: colors.text, fontSize: 15, paddingVertical: 0 },
  filterButton: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 4, right: 4, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: colors.bg, fontSize: 10, fontWeight: '700' },
  chipsScroll: { flexGrow: 0, marginHorizontal: -16 },
  chips: { flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32, paddingHorizontal: 12, borderRadius: 16,
    backgroundColor: colors.raised, borderWidth: 1, borderColor: colors.border },
  chipText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 13 },
  empty: { color: colors.mute, textAlign: 'center', marginTop: 32 },
  signIn: { paddingVertical: 18, alignItems: 'center' },
  signInText: { color: colors.mute, textDecorationLine: 'underline' },
})
