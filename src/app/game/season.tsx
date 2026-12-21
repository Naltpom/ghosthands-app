import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { getSeason } from '../../game/api'
import { boardRows, type Board } from '../../game/board'
import { BoardHints, BoardList } from '../../game/Leaderboard'
import { LEVELS, type Level } from '../../game/model'
import { useSession } from '../../lib/session'
import { useT } from '../../lib/usePrefs'
import { BackButton } from '../../ui/BackButton'
import { colors, fonts } from '../../ui/theme'

/** Saison du mois : un classement par mode, total des étoiles de la meilleure partie du mois sur chaque morceau. */
export default function SeasonScreen() {
  const { user } = useSession()
  const { t, lang } = useT()
  const [level, setLevel] = useState<Level>('normal')
  const [season, setSeason] = useState<{ month: string; board: Board } | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    setSeason(null)
    setFailed(false)
    getSeason(level).then(s => { if (alive) setSeason(s) }, () => { if (alive) setFailed(true) })
    return () => { alive = false }
  }, [level, user])

  const month = season && new Date(`${season.month}-01T12:00:00`).toLocaleDateString(lang, { month: 'long', year: 'numeric' })
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <BackButton />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.h1} accessibilityRole="header">{t('season.title')}</Text>
          <Text style={styles.sub} numberOfLines={1}>
            {[month, season ? t('game.players', { n: season.board.total }) : null].filter(Boolean).join(' · ')}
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
        <Text style={styles.sub}>{t('season.how')}</Text>
        {!season && !failed && <ActivityIndicator color={colors.accent} />}
        {failed && <Text style={styles.sub}>{t('common.error')}</Text>}
        {season && <BoardList rows={boardRows(season.board, 10)} level="normal" />}
        {season && season.board.me && !season.board.top.some(e => e.mine) && (
          <Text style={styles.sub}>{t('season.me', { rank: season.board.me.rank ?? '-', n: season.board.me.score })}</Text>
        )}
        <BoardHints board={season?.board ?? null} signedIn={!!user} full />
      </ScrollView>
    </SafeAreaView>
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
})
