import { router } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useT } from '../lib/usePrefs'
import { colors } from '../ui/theme'
import type { Board, BoardEntry } from './api'
import type { Level } from './model'

const SHOWN = 5

/** Score affiché : chrono en secondes au speedrun, points ailleurs. */
export function formatScore(level: Level, score: number): string {
  return level === 'speedrun' ? `${(score / 1000).toFixed(2)} s` : score.toLocaleString()
}

/** Premiers du classement, puis sa propre place si elle est plus bas ; sinon ce qu'il faut pour y entrer. */
export function Leaderboard({ board, level, signedIn, full }: { board: Board | null; level: Level; signedIn: boolean; full: boolean }) {
  const { t } = useT()
  const top = board?.top.slice(0, SHOWN) ?? []
  const me = board?.me
  const meBelow = me?.rank && !top.some(e => e.mine) ? me : null
  const hint = !signedIn ? { label: t('game.boardSignIn'), go: '/welcome' as const }
    : me && me.rank === null ? { label: t('game.boardHandle'), go: '/profile' as const } : null
  return (
    <View style={styles.box}>
      <Text style={styles.label}>{t('game.board')}</Text>
      {board && !top.length && <Text style={styles.sub}>{t('game.boardEmpty')}</Text>}
      {top.map(e => <Row key={`${e.rank}-${e.handle}`} e={e} level={level} />)}
      {meBelow && <Row e={meBelow} level={level} />}
      {!full && <Text style={styles.sub}>{t('game.boardPreview')}</Text>}
      {hint && (
        <Pressable accessibilityRole="button" onPress={() => router.push(hint.go)} hitSlop={6}>
          <Text style={styles.link}>{hint.label}</Text>
        </Pressable>
      )}
    </View>
  )
}

function Row({ e, level }: { e: BoardEntry; level: Level }) {
  const { t } = useT()
  return (
    <View style={styles.row}>
      <Text style={[styles.rank, e.mine && styles.mine]}>{e.rank}</Text>
      <Text style={[styles.name, e.mine && styles.mine]} numberOfLines={1}>{e.mine ? t('game.you') : `@${e.handle}`}</Text>
      <Text style={[styles.score, e.mine && styles.mine]}>{formatScore(level, e.score)}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  box: { gap: 8 },
  label: { color: colors.mute, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  sub: { color: colors.mute, fontSize: 13 },
  link: { color: colors.accent, fontSize: 14, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 24 },
  rank: { width: 24, color: colors.mute, fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  name: { flex: 1, color: colors.text, fontSize: 14 },
  score: { color: colors.text, fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  mine: { color: colors.accent },
})
