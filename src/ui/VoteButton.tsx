import { router } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, Text } from 'react-native'
import { Tap } from './Tap'
import { ApiError } from '../lib/api'
import type { CommunityGroove } from '../lib/compose'
import { setVote } from '../lib/compositions'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { touch } from '../social/live'
import { postKey } from '../social/liveModel'
import { Icon } from './Icon'
import { colors } from './theme'

/** Vote pour un morceau de la communauté ; mis à jour tout de suite, rétabli si l'API refuse. */
export function VoteButton({ groove, large }: { groove: Pick<CommunityGroove, 'id' | 'votes' | 'voted'>; large?: boolean }) {
  const { t } = useT()
  const { user, signIn } = useSession()
  const [busy, setBusy] = useState(false)

  const press = async () => {
    if (!user && !(await signIn())) return
    const next = !groove.voted
    const show = (voted: boolean, votes: number) => touch(postKey(groove.id), { liked: voted, likes: votes })
    show(next, groove.votes + (next ? 1 : -1))
    setBusy(true)
    try {
      const out = await setVote(groove.id, next)
      show(out.voted, out.votes)
    } catch (e) {
      show(groove.voted, groove.votes)
      if (e instanceof ApiError && e.status === 409) router.push(`/community/${groove.id}`)
    } finally { setBusy(false) }
  }

  return (
    <Tap accessibilityRole="button" accessibilityState={{ selected: groove.voted, disabled: busy }} disabled={busy}
      accessibilityLabel={t(groove.voted ? 'community.unvote' : 'community.vote')} accessibilityValue={{ text: t('community.votes', { n: groove.votes }) }}
      onPress={() => press()} hitSlop={6}
      style={({ pressed }) => [styles.btn, large && styles.large, groove.voted && styles.on, pressed && { opacity: 0.75 }]}>
      <Icon name="up" size={large ? 20 : 16} color={groove.voted ? colors.bg : colors.text} />
      <Text style={[styles.count, large && { fontSize: 16 }, groove.voted && { color: colors.bg }]}>
        {large ? t('community.votes', { n: groove.votes }) : groove.votes}
      </Text>
    </Tap>
  )
}

const styles = StyleSheet.create({
  btn: { minWidth: 52, minHeight: 44, borderRadius: 14, paddingHorizontal: 10, flexDirection: 'row', gap: 6, alignItems: 'center',
    justifyContent: 'center', backgroundColor: colors.line },
  large: { alignSelf: 'flex-start', minHeight: 48, paddingHorizontal: 18, borderRadius: 999 },
  on: { backgroundColor: colors.accent },
  count: { color: colors.text, fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
})
