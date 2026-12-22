import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { FavoriteButton } from '../../favorites/FavoriteButton'
import { BoardLink, GameButton, openGame } from '../../game/Promote'
import { SongFeedback } from '../../feedback/ui'
import { AdOffer } from '../../ads/AdOffer'
import { fetchNotes, refetchNotes } from '../../lib/catalog'
import { notesCover } from '../../lib/cover'
import { baseBpm, buildHits, countByLimb, formatTime, LIMBS, sectionsOf, type SheetNotes } from '../../lib/practice'
import { canPlayAll } from '../../lib/access'
import { useSession } from '../../lib/session'
import { AlsoOn } from '../../ui/AlsoOn'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { SongThumb } from '../../ui/SongThumb'
import { usePalette } from '../../ui/palette'
import { colors, fonts } from '../../ui/theme'
import { countByPart, INSTRUMENTS, isInstrument, isPitched, partsFor, PITCHED, type Part } from '../../instruments'
import type { Key } from '../../lib/i18n'
import { useT } from '../../lib/usePrefs'
import { Versions } from '../../social/ui/Versions'
import { DifficultyBars } from '../../listen/Difficulty'
import { ListenBar } from '../../listen/ListenBar'
import { PlayButton } from '../../listen/PlayButton'
import { catalogFull } from '../../listen/sources'
import { useStopOnBlur } from '../../listen/store'
import { VideoLinks } from '../../listen/VideoLinks'

export default function Song() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { entitlement } = useSession()
  const playAll = canPlayAll(entitlement)
  const { t } = useT()
  const [data, setData] = useState<SheetNotes | null>(null)
  const [error, setError] = useState(false)
  useStopOnBlur()

  useEffect(() => {
    fetchNotes(Number(id), playAll).then(setData, () => setError(true))
  }, [id, playAll])

  const palette = usePalette()
  const key = data && isInstrument(data.instrument) ? data.instrument : 'batterie'
  const parts = useMemo(() => {
    if (!data) return []
    if (!isPitched(key)) {
      const counts = countByLimb(buildHits(data.notes))
      return LIMBS.map((l): Part & { count: number } => ({ id: l, label: `limb.${l}` as Key, color: palette.limbs[l], count: counts[l] }))
    }
    const model = PITCHED[key]
    const notes = model.notes(data.notes)
    const { parts: list } = partsFor(model, notes)
    const counts = countByPart(notes, list)
    return list.map(p => ({ ...p, count: counts[p.id] }))
  }, [data, key, palette])
  const sections = useMemo(() => (data ? sectionsOf(data) : []), [data])
  const total = data ? data.full_duration ?? data.duration : 0
  const width = useWindowDimensions().width - 32
  const cover = useMemo(() => {
    if (!data) return []
    const span = (60 / baseBpm(data)) * 8
    const start = sections.length > 1 && sections[1].start + span <= data.duration ? sections[1].start : 0
    return notesCover(data.notes, !isPitched(key), start, span)
  }, [data, key, sections])
  const song = useMemo(() => ({ kind: 'sheet' as const, id: Number(id) }), [id])
  const hits = parts.reduce((n, p) => n + p.count, 0)

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <BackButton />
        {data && <FavoriteButton kind="sheet" id={data.id} />}
      </View>
      {error && <Text style={styles.sub}>{t('common.songError')}</Text>}
      {!data && !error && <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />}
      {data && (
        <>
          <ScrollView contentContainerStyle={{ gap: 20, paddingBottom: 16 }}>
            <View style={{ gap: 6 }}>
              <View>
                <SongThumb id={data.id} width={width} height={180} radius={20} noteHeight={7} notes={cover} hitLine />
                <View style={styles.listen} pointerEvents="box-none">
                  <PlayButton k={`song:${data.id}`} title={data.title} size={64} make={() => catalogFull(data)} />
                </View>
              </View>
              <ListenBar k={`song:${data.id}`} total={data.duration} />
            </View>
            <View style={{ gap: 4 }}>
              <Text style={styles.kicker}>{t(INSTRUMENTS[key].label)}</Text>
              <Text style={styles.h1} accessibilityRole="header">{data.title}</Text>
              <Text style={styles.sub}>
                {[data.composer, `${Math.round(baseBpm(data))} BPM`, data.time_signature, formatTime(total)].filter(Boolean).join(' · ')}
              </Text>
            </View>
            {!!data.piece_slug && <AlsoOn id={data.id} piece={data.piece_slug} />}
            {(!!data.level || !!data.videos?.length) && (
              <View style={styles.meta}>
                <DifficultyBars level={data.level} label />
                <VideoLinks videos={data.videos} />
              </View>
            )}
            {hits > 0 && (
              <View style={{ gap: 10 }}>
                <Text style={styles.h2} accessibilityRole="header">{t('song.whoPlays')}</Text>
                <View style={styles.bar} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                  {parts.filter(p => p.count > 0).map(p => <View key={p.id} style={{ flex: p.count, backgroundColor: p.color, borderRadius: 5 }} />)}
                </View>
                <View style={styles.legend}>
                  {parts.map(p => (
                    <View key={p.id} style={styles.legendItem}>
                      <Text style={styles.legendLabel} numberOfLines={1}>{t(p.label, p.params)}</Text>
                      <Text style={[styles.legendCount, { color: p.color }]}>{p.count}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
            {!data.full && (
              <Pressable accessibilityRole="button" onPress={() => router.push('/pro?why=song')} style={styles.preview}>
                <Text style={styles.previewText}>{t('song.preview', { s: Math.round(data.duration) })}</Text>
              </Pressable>
            )}
            {sections.length > 1 && (
              <View style={{ gap: 10 }}>
                <View style={styles.heading}>
                  <Text style={styles.h2} accessibilityRole="header">{t('song.sections')}</Text>
                  <Text style={styles.hint}>{t('song.loopHint')}</Text>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4 }} style={{ marginHorizontal: -16 }}>
                  <View style={{ width: 12 }} />
                  {sections.map((s, i) => (
                    <Pressable key={`${s.start}-${i}`} accessibilityRole="button" accessibilityLabel={`${s.name}, ${formatTime(s.start)}`}
                      style={({ pressed }) => [styles.section, { width: Math.max(76, ((s.end - s.start) / total) * width) }, pressed && { backgroundColor: colors.line }]}
                      onPress={() => router.push({ pathname: '/play/[id]', params: { id, section: String(i) } })}>
                      <Text style={styles.sectionName} numberOfLines={1}>{s.name}</Text>
                      <Text style={styles.sectionTime}>{formatTime(s.start)}</Text>
                    </Pressable>
                  ))}
                  <View style={{ width: 12 }} />
                </ScrollView>
              </View>
            )}
            <BoardLink song={song} title={data.title} />
            {!!data.piece_slug && <Versions piece={data.piece_slug} />}
            <SongFeedback song={`s${data.id}`} />
          </ScrollView>
          <View style={{ gap: 10 }}>
            {!data.full && (
              <AdOffer reward={{ kind: 'song', sheetId: data.id }} label={t('ads.song')} onGranted={setData}
                granted={() => refetchNotes(data.id, playAll).then(d => (d.full ? d : null))} />
            )}
            {!data.full && <Button label={t('song.unlock')} kind="ghost" onPress={() => router.push('/pro?why=song')} />}
            <View style={styles.actions}>
              <GameButton onPress={() => openGame(song)} />
              <Button label={t('song.practice')} style={{ flex: 1 }} onPress={() => router.push({ pathname: '/play/[id]', params: { id } })} />
            </View>
          </View>
        </>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, gap: 16 },
  kicker: { color: colors.mute, fontSize: 13, fontWeight: '600' },
  listen: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  h1: { color: colors.strong, fontSize: 28, lineHeight: 31, fontFamily: fonts.title, letterSpacing: -0.5 },
  h2: { color: colors.text, fontSize: 15, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 15 },
  hint: { color: colors.mute, fontSize: 13 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  bar: { flexDirection: 'row', gap: 3, height: 10 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, columnGap: 8 },
  legendItem: { flexGrow: 1, flexBasis: '22%', minWidth: 0 },
  legendLabel: { color: colors.mute, fontSize: 13 },
  legendCount: { fontSize: 15, fontWeight: '700' },
  preview: { borderRadius: 12, borderWidth: 1, borderColor: colors.accent, padding: 14 },
  previewText: { color: colors.accent, fontSize: 14 },
  actions: { flexDirection: 'row', gap: 10 },
  section: { height: 56, borderRadius: 10, backgroundColor: colors.raised, paddingHorizontal: 10, justifyContent: 'center' },
  sectionName: { color: colors.text, fontSize: 13, fontWeight: '600' },
  sectionTime: { color: colors.mute, fontSize: 12 },
})
