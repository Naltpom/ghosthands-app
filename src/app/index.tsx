import { router } from 'expo-router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { fetchCatalog, type SheetSummary } from '../lib/catalog'
import { useSession } from '../lib/session'
import { Button } from '../ui/Button'
import { Community } from '../ui/Community'
import { InboxButton } from '../social/ui/InboxButton'
import { MySongs } from '../ui/MySongs'
import { Icon } from '../ui/Icon'
import { colors } from '../ui/theme'
import { INSTRUMENT_KEYS, INSTRUMENTS, isInstrument } from '../instruments'
import { savePrefs, usePrefs, useT } from '../lib/usePrefs'

export default function Catalog() {
  const { user, entitlement, signIn } = useSession()
  const { t } = useT()
  const prefs = usePrefs()
  const [sheets, setSheets] = useState<SheetSummary[] | null>(null)
  const [error, setError] = useState<'catalog.error' | null>(null)
  const [query, setQuery] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [tab, setTab] = useState<'library' | 'community' | 'mine'>('library')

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
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (sheets ?? []).filter(s => s.instrument === instrument && (!q || `${s.title} ${s.composer ?? ''}`.toLowerCase().includes(q)))
  }, [sheets, query, instrument])

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.h1} accessibilityRole="header">Ghost Hands</Text>
        <View style={styles.actions}>
          {entitlement.pro
            ? <Pressable accessibilityRole="button" accessibilityLabel="Pro" onPress={() => router.push('/pro')} hitSlop={12}>
                <Text style={styles.pro}>PRO</Text>
              </Pressable>
            : <Button label={t('common.goPro')} kind="chipOn" style={styles.goPro} onPress={() => router.push('/pro')} />}
          <InboxButton />
          <Pressable accessibilityRole="button" accessibilityLabel={t('catalog.settings')} onPress={() => router.push('/settings')}
            style={({ pressed }) => [styles.account, pressed && { opacity: 0.75 }]}>
            <Icon name="user" size={22} color={colors.text} />
          </Pressable>
        </View>
      </View>
      <View style={styles.segments} accessibilityRole="tablist">
        {([['library', 'compose.tabLibrary'], ['community', 'community.tab'], ['mine', 'compose.tabMine']] as const).map(([id, label]) => (
          <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: tab === id }} onPress={() => setTab(id)}
            style={[styles.segment, tab === id && styles.segmentOn]}>
            <Text style={[styles.segmentText, tab === id && styles.segmentTextOn]}>{t(label)}</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'mine' ? <MySongs /> : tab === 'community' ? <Community /> : (<>
      <TextInput value={query} onChangeText={setQuery} placeholder={t('catalog.searchHint')} placeholderTextColor={colors.mute}
        accessibilityLabel={t('catalog.search')} style={styles.search} autoCorrect={false} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={styles.tabs}
        accessibilityLabel={t('catalog.instruments')}>
        {INSTRUMENT_KEYS.map(key => (
          <Button key={key} label={t(INSTRUMENTS[key].label)} kind={instrument === key ? 'chipOn' : 'chip'} onPress={() => savePrefs({ instrument: key })} />
        ))}
      </ScrollView>
      {error && <Text style={styles.error}>{t(error)}</Text>}
      {!sheets && !error
        ? <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />
        : (
          <FlatList data={shown} keyExtractor={s => String(s.id)} contentContainerStyle={{ gap: 10, paddingBottom: 32 }}
            refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.accent}
              onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false) }} />}
            ListEmptyComponent={sheets ? <Text style={styles.empty}>{t('catalog.empty')}</Text> : undefined}
            ListFooterComponent={!user ? (
              <Pressable accessibilityRole="button" onPress={() => void signIn()} style={styles.signIn}>
                <Text style={styles.signInText}>{t('catalog.signIn')}</Text>
              </Pressable>
            ) : (
              <Pressable accessibilityRole="button" onPress={() => router.push('/settings')} style={styles.signIn}>
                <Text style={styles.signInText}>{t('catalog.account', { name: user.email ?? user.name ?? '' })}</Text>
              </Pressable>
            )}
            renderItem={({ item }) => (
              <Pressable accessibilityRole="button" onPress={() => router.push(`/song/${item.id}`)}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}>
                <View style={styles.badge}><Text style={styles.badgeText}>{item.title.slice(0, 1).toUpperCase()}</Text></View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                  {!!item.composer && <Text style={styles.sub} numberOfLines={1}>{item.composer}</Text>}
                </View>
                <Text style={[styles.tag, { color: item.free ? colors.free : colors.mute }]}>{t(item.free ? 'catalog.free' : 'catalog.pro')}</Text>
              </Pressable>
            )} />
        )}
      </>)}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20, gap: 16, paddingTop: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  h1: { color: colors.strong, fontSize: 28, fontWeight: '700' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  account: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  goPro: { backgroundColor: colors.accent },
  pro: { color: colors.accent, fontWeight: '700', letterSpacing: 1 },
  segments: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 999, padding: 4, gap: 4 },
  segment: { flex: 1, minHeight: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  segmentOn: { backgroundColor: colors.text },
  segmentText: { color: '#CBD5E1', fontSize: 14, fontWeight: '600' },
  segmentTextOn: { color: colors.bg },
  search: { height: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, color: colors.text, paddingHorizontal: 14, fontSize: 15 },
  tabsScroll: { flexGrow: 0, marginHorizontal: -20 },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 20 },
  error: { color: '#FCA5A5' },
  empty: { color: colors.mute, textAlign: 'center', marginTop: 32 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 14, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  badge: { width: 48, height: 48, borderRadius: 10, backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: colors.accent, fontSize: 20, fontWeight: '700' },
  title: { color: colors.strong, fontSize: 15, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 13 },
  tag: { fontSize: 12, fontWeight: '600' },
  signIn: { paddingVertical: 18, alignItems: 'center' },
  signInText: { color: colors.mute, textDecorationLine: 'underline' },
})
