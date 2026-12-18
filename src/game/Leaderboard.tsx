import { router } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useT } from '../lib/usePrefs'
import { colors } from '../ui/theme'
import { boardRows, formatScore, type Board, type BoardRow } from './board'
import type { Level } from './model'

export const PODIUM = ['#F2E6B8', '#C0C7D6', '#E0A57A']

/** Lignes du classement dans une carte : les premiers, un saut, puis le joueur entouré de ses voisins. */
export function BoardList({ rows, level }: { rows: BoardRow[]; level: Level }) {
  const { t } = useT()
  if (!rows.length) return null
  return (
    <View style={styles.card}>
      {rows.map((r, i) => r.kind === 'gap' ? (
        <Text key={`gap-${i}`} style={styles.gap}>{r.more ? `· · ·  ${t('game.more', { n: r.more })}` : '· · ·'}</Text>
      ) : (
        <View key={`${r.entry.rank}-${r.entry.handle}`} style={[styles.row, r.entry.mine && styles.rowMine]}>
          <Text style={[styles.rank, r.entry.rank !== null && r.entry.rank <= 3 && { color: PODIUM[r.entry.rank - 1] }, r.entry.mine && styles.mine]}>
            {r.entry.rank}
          </Text>
          <Text style={[styles.name, r.entry.mine && styles.mineName]} numberOfLines={1}>
            {r.entry.mine ? t('game.you') : `@${r.entry.handle}`}
          </Text>
          <Text style={[styles.score, r.entry.mine && styles.mine]}>{formatScore(level, r.entry.score)}</Text>
        </View>
      ))}
    </View>
  )
}

/** Ce qui manque pour entrer au classement : un compte, puis un pseudo ; et le rappel qu'un aperçu ne compte pas. */
export function BoardHints({ board, signedIn, full }: { board: Board | null; signedIn: boolean; full: boolean }) {
  const { t } = useT()
  const hint = !signedIn ? { label: t('game.boardSignIn'), go: '/welcome' as const }
    : board?.me && board.me.rank === null ? { label: t('game.boardHandle'), go: '/profile' as const } : null
  return (
    <>
      {board && !board.top.length && <Text style={styles.sub}>{t('game.boardEmpty')}</Text>}
      {!full && <Text style={styles.sub}>{t('game.boardPreview')}</Text>}
      {hint && (
        <Pressable accessibilityRole="link" onPress={() => router.push(hint.go)} hitSlop={8} style={styles.hint}>
          <Text style={styles.link}>{hint.label}</Text>
        </Pressable>
      )}
    </>
  )
}

/** Version courte, sous un résultat : le podium puis les voisins du joueur. */
export function BoardShort({ board, level }: { board: Board | null; level: Level }) {
  return board ? <BoardList rows={boardRows(board, 3)} level={level} /> : null
}


const styles = StyleSheet.create({
  card: { backgroundColor: '#121829', borderRadius: 18, paddingVertical: 4, paddingHorizontal: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40, paddingHorizontal: 12, borderRadius: 14 },
  rowMine: { backgroundColor: 'rgba(125, 211, 252, 0.12)' },
  rank: { width: 30, color: '#8592AD', fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  name: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '500' },
  score: { color: colors.text, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  mine: { color: colors.accent },
  mineName: { color: colors.accent, fontWeight: '800' },
  gap: { color: '#8592AD', fontSize: 13, paddingHorizontal: 12, paddingVertical: 6 },
  sub: { color: colors.mute, fontSize: 13, lineHeight: 18 },
  hint: { minHeight: 44, justifyContent: 'center' },
  link: { color: colors.accent, fontSize: 14, fontWeight: '700' },
})
