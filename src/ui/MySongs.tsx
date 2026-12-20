import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { INSTRUMENTS, isInstrument } from '../instruments'
import type { CompositionSummary, Shares } from '../lib/compose'
import { listCompositions } from '../lib/compositions'
import { LOCALES, type Translate } from '../lib/i18n'
import { useT } from '../lib/usePrefs'
import { Icon } from './Icon'
import { colors } from './theme'

const TAG = { pending: 'compose.inReview', selected: 'compose.selected', declined: 'compose.declined' } as const

function ago(iso: string, t: Translate, locale: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return t('compose.justNow')
  if (s < 3600) return t('compose.minAgo', { n: Math.floor(s / 60) })
  if (s < 86400) return t('compose.hAgo', { n: Math.floor(s / 3600) })
  return new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short' })
}

/** « My songs » : les compositions du compte, les façons d'en créer et les partages du mois. */
export function MySongs() {
  const { t, lang } = useT()
  const [songs, setSongs] = useState<CompositionSummary[] | null>(null)
  const [shares, setShares] = useState<Shares | null>(null)
  const [error, setError] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      const d = await listCompositions()
      setSongs(d.compositions)
      setShares(d.shares)
      setError(false)
    } catch {
      setSongs(s => s ?? [])
      setError(true)
    }
  }, [])

  useFocusEffect(useCallback(() => { void load() }, [load]))

  if (!songs) return <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />

  return (
    <FlatList data={songs} keyExtractor={s => String(s.id)} contentContainerStyle={{ gap: 10, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.accent}
        onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false) }} />}
      ListHeaderComponent={
        <View style={{ gap: 10 }}>
          <Pressable accessibilityRole="button" onPress={() => router.push('/compose/new')} style={({ pressed }) => [styles.create, pressed && { opacity: 0.85 }]}>
            <View style={styles.plus}><Icon name="plus" size={22} color={colors.bg} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.createTitle}>{t('compose.new')}</Text>
              <Text style={styles.createSub}>{t('compose.newSub')}</Text>
            </View>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push('/compose/import')} style={({ pressed }) => [styles.create, pressed && { opacity: 0.85 }]}>
            <View style={styles.plus}><Icon name="camera" size={22} color={colors.bg} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.createTitle}>{t('import.entry')}</Text>
              <Text style={styles.createSub}>{t('import.entrySub')}</Text>
            </View>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push('/compose/midi')} style={({ pressed }) => [styles.create, pressed && { opacity: 0.85 }]}>
            <View style={styles.plus}><Icon name="note" size={22} color={colors.bg} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.createTitle}>{t('midi.entry')}</Text>
              <Text style={styles.createSub}>{t('midi.entrySub')}</Text>
            </View>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push('/compose/audio')} style={({ pressed }) => [styles.create, pressed && { opacity: 0.85 }]}>
            <View style={styles.plus}><Icon name="mic" size={22} color={colors.bg} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.createTitle}>{t('audio.entry')}</Text>
              <Text style={styles.createSub}>{t('audio.entrySub')}</Text>
            </View>
          </Pressable>
          {shares?.limit != null && (
            <Pressable accessibilityRole="button" onPress={() => router.push('/pro?why=share')} style={styles.lapsed}>
              <Text style={styles.lapsedText}>{t('share.quota', { used: shares.used, limit: shares.limit })}</Text>
            </Pressable>
          )}
        </View>
      }
      ListEmptyComponent={
        <Text style={styles.empty}>{t(error ? 'compose.listError' : 'compose.listEmpty')}</Text>
      }
      renderItem={({ item }) => (
        <Pressable accessibilityRole="button" onPress={() => router.push(`/compose/${item.id}`)}
          accessibilityHint={t('compose.openHint')} style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}>
          <View style={styles.badge}><Text style={styles.badgeText}>{item.title.slice(0, 1).toUpperCase()}</Text></View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
            <Text style={styles.sub} numberOfLines={1}>
              {isInstrument(item.instrument) ? `${t(INSTRUMENTS[item.instrument].label)} · ` : ''}{t('compose.meta', { bpm: item.bpm, beats: item.beats_per_bar, ago: ago(item.updated_at, t, LOCALES[lang]),
                bars: item.bars > 1 ? t('compose.barsN', { n: item.bars }) : t('compose.bars1') })}
            </Text>
          </View>
          {item.submission && (
            <Text style={[styles.tag, item.submission.status === 'selected' && { color: colors.free }]}>{t(TAG[item.submission.status])}</Text>
          )}
        </Pressable>
      )} />
  )
}

const styles = StyleSheet.create({
  create: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 16, marginBottom: 4,
    backgroundColor: 'rgba(125, 211, 252, 0.08)', borderWidth: 1, borderColor: 'rgba(125, 211, 252, 0.3)' },
  plus: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  createTitle: { color: colors.strong, fontSize: 16, fontWeight: '700' },
  createSub: { color: colors.mute, fontSize: 13 },
  lapsed: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.accent, marginBottom: 4 },
  lapsedText: { color: colors.accent, fontSize: 14 },
  empty: { color: colors.mute, textAlign: 'center', marginTop: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 14, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  badge: { width: 48, height: 48, borderRadius: 10, backgroundColor: colors.highway, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: colors.accent, fontSize: 20, fontWeight: '700' },
  title: { color: colors.strong, fontSize: 15, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 13 },
  tag: { color: colors.accent, fontSize: 12, fontWeight: '600' },
})
