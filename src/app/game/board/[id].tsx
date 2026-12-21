import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { gameSong, getBoard } from '../../../game/api'
import { boardRows, formatScore, type Board, type BoardEntry } from '../../../game/board'
import { BoardHints, BoardList, PODIUM } from '../../../game/Leaderboard'
import { LEVELS, type Level } from '../../../game/model'
import { useSession } from '../../../lib/session'
import { useT } from '../../../lib/usePrefs'
import { BackButton } from '../../../ui/BackButton'
import { colors, fonts } from '../../../ui/theme'

/** Classement complet d'un morceau : un onglet par mode, le podium, les places 4 à 10, puis le joueur et ses voisins. */
export default function GameBoard() {
  const { id, level: start, title, source, track } = useLocalSearchParams<{ id: string; level?: Level; title?: string; source?: string; track?: string }>()
  const { user } = useSession()
  const { t } = useT()
  const [level, setLevel] = useState<Level>(start && LEVELS.includes(start) ? start : 'normal')
  const [board, setBoard] = useState<Board | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setBoard(null)
    setFailed(false)
    getBoard(gameSong(id, source, track), level).then(setBoard, () => setFailed(true))
  }, [id, source, track, level, user])

  const podium = board?.top.slice(0, 3) ?? []
  const rows = board ? boardRows(board, 10).slice(podium.length) : []

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <BackButton />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.h1} accessibilityRole="header">{t('game.board')}</Text>
          <Text style={styles.sub} numberOfLines={1}>
            {[title, board ? t('game.players', { n: board.total }) : null].filter(Boolean).join(' · ')}
          </Text>
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.tabs}>
        {LEVELS.map(l => (
          <Pressable key={l} accessibilityRole="tab" accessibilityState={{ selected: l === level }} onPress={() => setLevel(l)}
            style={[styles.tab, l === level && styles.tabOn]}>
            <Text style={[styles.tabText, l === level && styles.tabTextOn]}>{t(`game.level.${l}`)}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <ScrollView contentContainerStyle={styles.body}>
        {!board && !failed && <ActivityIndicator color={colors.accent} />}
        {failed && <Text style={styles.sub}>{t('common.error')}</Text>}
        {podium.length > 0 && (
          <View style={styles.podium}>
            {[1, 0, 2].map(i => podium[i] && <Step key={i} e={podium[i]} place={i} level={level} me={t('game.you')} />)}
          </View>
        )}
        <BoardList rows={rows} level={level} />
        <BoardHints board={board} signedIn={!!user} full />
        <Pressable accessibilityRole="link" onPress={() => router.push('/game/season')} style={styles.season}>
          <Text style={styles.seasonText}>{t('season.open')} ›</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  )
}

const STEP = [84, 64, 48]

function Step({ e, place, level, me }: { e: BoardEntry; place: number; level: Level; me: string }) {
  const color = PODIUM[place]
  const size = place === 0 ? 56 : 46
  const name = e.mine ? me : `@${e.handle}`
  return (
    <View style={styles.step} accessible accessibilityLabel={`${place + 1}. ${name}, ${formatScore(level, e.score)}`}>
      <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
        <Text style={styles.initial}>{(e.handle ?? '?').slice(0, 1).toUpperCase()}</Text>
      </View>
      <Text style={[styles.stepName, e.mine && { color: colors.accent }]} numberOfLines={1}>{name}</Text>
      <Text style={styles.sub}>{formatScore(level, e.score)}</Text>
      <View style={[styles.block, { height: STEP[place], backgroundColor: `${color}22` }]}>
        <Text style={[styles.place, { color }]}>{place + 1}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 12, gap: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  h1: { color: colors.strong, fontSize: 22, fontFamily: fonts.title, letterSpacing: -0.3 },
  sub: { color: colors.mute, fontSize: 13, lineHeight: 18 },
  tabs: { gap: 6 },
  tab: { height: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1.5, borderColor: colors.border, justifyContent: 'center' },
  tabOn: { backgroundColor: colors.text, borderColor: colors.text },
  tabText: { color: colors.mute, fontSize: 14, fontWeight: '700' },
  tabTextOn: { color: colors.bg },
  body: { gap: 14, paddingBottom: 24 },
  podium: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingTop: 8 },
  step: { flex: 1, alignItems: 'center', gap: 4 },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  initial: { color: colors.bg, fontSize: 18, fontWeight: '800' },
  stepName: { color: colors.strong, fontSize: 13, fontWeight: '700', maxWidth: '100%' },
  block: { alignSelf: 'stretch', borderTopLeftRadius: 12, borderTopRightRadius: 12, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, alignItems: 'center', paddingTop: 8, marginTop: 4 },
  place: { fontSize: 20, fontFamily: fonts.title },
  season: { minHeight: 44, justifyContent: 'center' },
  seasonText: { color: colors.accent, fontSize: 14, fontWeight: '700' },
})
