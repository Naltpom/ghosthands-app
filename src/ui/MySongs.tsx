import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { INSTRUMENTS, isInstrument } from '../instruments'
import { LANE_LIMB, type CompositionSummary } from '../lib/compose'
import { listCompositions } from '../lib/compositions'
import { LIMB_COLORS } from '../lib/practice'
import { LOCALES, type Translate } from '../lib/i18n'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { Button } from './Button'
import { Icon } from './Icon'
import { colors } from './theme'

const TAG = { pending: 'compose.inReview', selected: 'compose.selected', declined: 'compose.declined' } as const

// Motif de l'illustration : [colonne, piste] d'un rythme simple, colonne = croche.
const MOTIF: [number, number][] = [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [0, 8], [4, 8], [5, 8], [2, 3], [6, 3], [7, 2]]

function ago(iso: string, t: Translate, locale: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return t('compose.justNow')
  if (s < 3600) return t('compose.minAgo', { n: Math.floor(s / 60) })
  if (s < 86400) return t('compose.hAgo', { n: Math.floor(s / 3600) })
  return new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short' })
}

function Motif() {
  return (
    <View style={styles.motif} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {[1, 3, 8, 2].map(lane => (
        <View key={lane} style={styles.motifRow}>
          {Array.from({ length: 8 }, (_, col) => {
            const on = MOTIF.some(([c, l]) => c === col && l === lane)
            return <View key={col} style={[styles.motifCell, on && { backgroundColor: LIMB_COLORS[LANE_LIMB[lane]] }]} />
          })}
        </View>
      ))}
    </View>
  )
}

/** « My songs » : les compositions du compte, ou l'invitation à passer Pro pour en écrire. */
export function MySongs() {
  const { entitlement } = useSession()
  const { t, lang } = useT()
  const [songs, setSongs] = useState<CompositionSummary[] | null>(null)
  const [error, setError] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      setSongs(await listCompositions())
      setError(false)
    } catch {
      setSongs(s => s ?? [])
      setError(true)
    }
  }, [])

  useFocusEffect(useCallback(() => { void load() }, [load]))

  if (!entitlement.pro && !songs?.length) {
    return (
      <View style={styles.pitch}>
        <Motif />
        <Text style={styles.pitchTitle} accessibilityRole="header">{t('compose.pitchTitle')}</Text>
        <Text style={styles.pitchText}>{t('compose.pitchText')}</Text>
        <Button label={t('common.goPro')} onPress={() => router.push('/pro?why=create')} />
      </View>
    )
  }

  if (!songs) return <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />

  return (
    <FlatList data={songs} keyExtractor={s => String(s.id)} contentContainerStyle={{ gap: 10, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.accent}
        onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false) }} />}
      ListHeaderComponent={entitlement.pro ? (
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
        </View>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => router.push('/pro?why=create')} style={styles.lapsed}>
          <Text style={styles.lapsedText}>{t('compose.lapsed')}</Text>
        </Pressable>
      )}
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
  pitch: { marginTop: 8, padding: 20, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, gap: 14 },
  pitchTitle: { color: colors.strong, fontSize: 22, fontWeight: '700' },
  pitchText: { color: colors.mute, fontSize: 15, lineHeight: 21 },
  motif: { gap: 5, padding: 14, borderRadius: 14, backgroundColor: colors.highway },
  motifRow: { flexDirection: 'row', gap: 5 },
  motifCell: { flex: 1, height: 16, borderRadius: 5, backgroundColor: 'rgba(148,163,184,0.08)' },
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
