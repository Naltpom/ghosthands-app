import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { ModalSheet } from '../ui/ModalSheet'
import { SheetScroll } from '../ui/SheetPanel'
import { colors, fonts } from '../ui/theme'
import { getBoard, songParams, type GameSong } from './api'
import { boardSummary, type Board } from './board'

export const openGame = (song: GameSong) => router.push({ pathname: '/game/[id]', params: songParams(song) })

/** Classement Normal du morceau, relu quand le compte change ; null tant qu'il n'est pas arrivé ou s'il échoue. */
function useBoard(song: GameSong | null): Board | null {
  const uid = useSession().user?.id
  const [board, setBoard] = useState<Board | null>(null)
  const kind = song?.kind
  const id = song?.id
  const track = song?.track
  useFocusEffect(useCallback(() => {
    if (!kind || id === undefined) return
    let live = true
    getBoard({ kind, id, track }, 'normal').then(b => { if (live) setBoard(b) }, () => {})
    return () => { live = false }
  }, [kind, id, track, uid]))
  return board
}

function summaryLine(board: Board | null, t: ReturnType<typeof useT>['t']): string | null {
  const s = board && boardSummary(board)
  if (!s) return board ? t('game.boardEmpty') : null
  return [s.leader && t('game.leader', s.leader), s.best && t('game.yourBest', { score: s.best })].filter(Boolean).join(' · ')
}

/** Bouton nommé qui ouvre le jeu, à côté de l'entraînement. */
export function GameButton({ onPress }: { onPress: () => void }) {
  const { t } = useT()
  return <Button label={t('game.open')} kind="outline" style={{ flex: 1 }} onPress={onPress}
    icon={<Icon name="gamepad" size={22} color={colors.text} />} />
}

/** Ligne de la fiche morceau vers son classement : nombre de joueurs, le premier et le meilleur score du compte. */
export function BoardLink({ song, title }: { song: GameSong; title: string }) {
  const { t } = useT()
  const board = useBoard(song)
  const line = summaryLine(board, t)
  return (
    <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/game/board/[id]', params: { ...songParams(song), title } })}
      style={({ pressed }) => [styles.link, pressed && { backgroundColor: colors.raised }]}>
      <View style={styles.badge}><Icon name="gamepad" size={22} color={colors.accent} /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.linkTitle}>{board ? `${t('game.board')} · ${t('game.players', { n: board.total })}` : t('game.board')}</Text>
        {!!line && <Text style={styles.sub} numberOfLines={1}>{line}</Text>}
      </View>
      <View style={styles.chevron}><Icon name="chevron" size={18} color={colors.mute} /></View>
    </Pressable>
  )
}

/** Fin d'un entraînement sur le morceau entier : propose de le rejouer en jeu. */
export function PlayItSheet({ song, open, onClose }: { song: GameSong; open: boolean; onClose: () => void }) {
  const { t } = useT()
  const line = summaryLine(useBoard(open ? song : null), t)
  return (
    <ModalSheet open={open} onClose={onClose}>
      <SheetScroll contentContainerStyle={{ gap: 14 }}>
        <Text style={styles.h2} accessibilityRole="header">{t('game.endTitle')}</Text>
        <Text style={styles.text}>{t('game.endText')}</Text>
        {!!line && <Text style={styles.sub}>{line}</Text>}
        <Button label={t('game.playIt')} icon={<Icon name="gamepad" size={22} color={colors.bg} />}
          onPress={() => { onClose(); openGame(song) }} />
        <Button label={t('game.practiceAgain')} kind="outline" onPress={onClose} />
      </SheetScroll>
    </ModalSheet>
  )
}

const styles = StyleSheet.create({
  link: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: colors.card,
    borderWidth: 1, borderColor: colors.border },
  badge: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center' },
  chevron: { transform: [{ rotate: '90deg' }] },
  linkTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  h2: { color: colors.strong, fontSize: 24, lineHeight: 28, fontFamily: fonts.title },
  text: { color: colors.mute, fontSize: 15, lineHeight: 21 },
  sub: { color: colors.mute, fontSize: 12 },
})
