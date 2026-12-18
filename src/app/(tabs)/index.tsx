import { router } from 'expo-router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { fetchCatalog, type SheetSummary } from '../../lib/catalog'
import { useSession } from '../../lib/session'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { OfferPill } from '../../ui/OfferPill'
import { SongThumb } from '../../ui/SongThumb'
import { ScreenTitle } from '../../ui/ScreenTitle'
import { colors, fonts } from '../../ui/theme'
import { INSTRUMENT_KEYS, INSTRUMENTS, isInstrument } from '../../instruments'
import { savePrefs, usePrefs, useT } from '../../lib/usePrefs'
import { canPlayAll } from '../../lib/access'
import { DifficultyBars, DifficultyFilter } from '../../listen/Difficulty'
import { byDifficulty, type DifficultySort } from '../../listen/logic'
import { PlayButton } from '../../listen/PlayButton'
import { catalogCard } from '../../listen/sources'
import { useStopOnBlur } from '../../listen/store'

const open = (id: number) => router.push(`/song/${id}`)

function Listen({ sheet, size }: { sheet: SheetSummary; size: number }) {
  const { entitlement } = useSession()
  const playAll = canPlayAll(entitlement)
  return <PlayButton k={`sheet:${sheet.id}`} title={sheet.title} size={size} make={() => catalogCard(sheet, playAll)} />
}

function Latest({ sheet }: { sheet: SheetSummary }) {
  const { t } = useT()
  return (
    <Pressable accessibilityRole="button" onPress={() => open(sheet.id)} style={({ pressed }) => [styles.latest, pressed && { opacity: 0.85 }]}>
      <View style={styles.latestBody}>
        <View style={{ gap: 4 }}>
          <Text style={styles.kicker}>{t('catalog.latest')}</Text>
          <Text style={styles.latestTitle} numberOfLines={2}>{sheet.title}</Text>
          {!!sheet.composer && <Text style={styles.sub} numberOfLines={1}>{sheet.composer}</Text>}
        </View>
        <View style={styles.play}>
          <Icon name="play" size={16} color={colors.bg} />
          <Text style={styles.playText}>{t('catalog.play')}</Text>
        </View>
      </View>
      <View>
        <SongThumb id={sheet.id} width={116} height={176} radius={0} noteHeight={6} hitLine />
        <View style={styles.listen} pointerEvents="box-none"><Listen sheet={sheet} size={44} /></View>
      </View>
    </Pressable>
  )
}

function Row({ sheet }: { sheet: SheetSummary }) {
  const { t } = useT()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${sheet.title}${sheet.composer ? `, ${sheet.composer}` : ''}, ${t(sheet.free ? 'catalog.free' : 'catalog.pro')}`}
      onPress={() => open(sheet.id)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}>
      <View>
        <SongThumb id={sheet.id} instrument={sheet.instrument} width={56} height={56} badge />
        <View style={styles.listen} pointerEvents="box-none"><Listen sheet={sheet} size={30} /></View>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={styles.title} numberOfLines={1}>{sheet.title}</Text>
        {!!sheet.composer && <Text style={styles.sub} numberOfLines={1}>{sheet.composer}</Text>}
        <DifficultyBars level={sheet.level} />
      </View>
      {sheet.free
        ? <Text style={styles.free}>{t('catalog.free')}</Text>
        : <Icon name="lock" size={18} color={colors.mute} />}
    </Pressable>
  )
}

export default function Catalog() {
  const { user, entitlement, signIn } = useSession()
  const { t } = useT()
  const prefs = usePrefs()
  const [sheets, setSheets] = useState<SheetSummary[] | null>(null)
  const [error, setError] = useState<'catalog.error' | null>(null)
  const [query, setQuery] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [level, setLevel] = useState<number | null>(null)
  const [sort, setSort] = useState<DifficultySort>('none')
  useStopOnBlur()

  const load = useCallback(async () => {
    try {
      setSheets(await fetchCatalog())
      setError(null)
    } catch {
      setError('catalog.error')
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const instrument = isInstrument(prefs.instrument) ? prefs.instrument : 'batterie'
  const q = query.trim().toLowerCase()
  const shown = useMemo(() => byDifficulty((sheets ?? []).filter(s => s.instrument === instrument
    && (!q || `${s.title} ${s.composer ?? ''}`.toLowerCase().includes(q))), level, sort), [sheets, q, instrument, level, sort])
  const filtered = !!q || level !== null || sort !== 'none'
  const latest = useMemo(() => (filtered || shown.length < 2 ? null : shown.reduce((a, b) => (b.id > a.id ? b : a))), [shown, filtered])

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FlatList data={shown} keyExtractor={s => String(s.id)} contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.accent}
          onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false) }} />}
        ListHeaderComponent={
          <View style={{ gap: 16 }}>
            <ScreenTitle title="Ghost Hands">
              {entitlement.plan
                ? <Text style={styles.pro} onPress={() => router.push('/pro')}>{t(`tier.badge.${entitlement.plan}`)}</Text>
                : <Button label={t('common.goPro')} kind="chipOn" style={styles.goPro} onPress={() => router.push('/pro')} />}
            </ScreenTitle>
            <OfferPill />
            <View style={styles.search}>
              <Icon name="search" size={18} color={colors.mute} />
              <TextInput value={query} onChangeText={setQuery} placeholder={t('catalog.searchHint')} placeholderTextColor={colors.mute}
                accessibilityLabel={t('catalog.search')} style={styles.searchInput} autoCorrect={false} />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={styles.tabs}
              accessibilityLabel={t('catalog.instruments')}>
              {INSTRUMENT_KEYS.map(key => (
                <Button key={key} label={t(INSTRUMENTS[key].label)} kind={instrument === key ? 'chipOn' : 'chip'} onPress={() => savePrefs({ instrument: key })}
                  icon={<Icon name={key} size={18} color={instrument === key ? colors.bg : colors.mute} />} />
              ))}
            </ScrollView>
            <DifficultyFilter level={level} sort={sort} onLevel={setLevel} onSort={setSort} />
            {error && <Text style={styles.error}>{t(error)}</Text>}
            {!sheets && !error && <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />}
            {latest && <Latest sheet={latest} />}
            {!!sheets && shown.length > 0 && (
              <View style={styles.heading}>
                <Text style={styles.h2} accessibilityRole="header">{t('tabs.library')}</Text>
                <Text style={styles.sub}>{t('catalog.count', { n: shown.length })}</Text>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={sheets ? <Text style={styles.empty}>{t('catalog.empty')}</Text> : undefined}
        ListFooterComponent={!user ? (
          <Pressable accessibilityRole="button" onPress={() => void signIn()} style={styles.signIn}>
            <Text style={styles.signInText}>{t('catalog.signIn')}</Text>
          </Pressable>
        ) : undefined}
        renderItem={({ item }) => <Row sheet={item} />} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  list: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24, gap: 4 },
  goPro: { backgroundColor: colors.pro, minHeight: 36 },
  pro: { color: colors.pro, fontWeight: '700', letterSpacing: 1 },
  search: { height: 44, borderRadius: 12, backgroundColor: colors.card, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 },
  searchInput: { flex: 1, color: colors.text, fontSize: 15, paddingVertical: 0 },
  tabsScroll: { flexGrow: 0, marginHorizontal: -16 },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  latest: { flexDirection: 'row', height: 176, borderRadius: 20, backgroundColor: colors.card, overflow: 'hidden' },
  latestBody: { flex: 1, minWidth: 0, padding: 18, justifyContent: 'space-between' },
  kicker: { color: colors.mute, fontSize: 13 },
  latestTitle: { color: colors.strong, fontSize: 24, lineHeight: 27, fontFamily: fonts.title },
  play: { alignSelf: 'flex-start', minHeight: 40, paddingLeft: 12, paddingRight: 16, borderRadius: 20, backgroundColor: colors.primary,
    flexDirection: 'row', alignItems: 'center', gap: 6 },
  playText: { color: colors.bg, fontSize: 15, fontWeight: '600' },
  heading: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 4 },
  h2: { color: colors.strong, fontSize: 20, fontFamily: fonts.title },
  error: { color: colors.danger },
  empty: { color: colors.mute, textAlign: 'center', marginTop: 32 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64 },
  listen: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.strong, fontSize: 16, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 13 },
  free: { color: colors.free, fontSize: 12, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: '#12302A' },
  signIn: { paddingVertical: 18, alignItems: 'center' },
  signInText: { color: colors.mute, textDecorationLine: 'underline' },
})
