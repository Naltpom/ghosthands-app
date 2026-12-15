import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { CommunityGroove, Draft } from '../../lib/compose'
import { getCommunity } from '../../lib/compositions'
import { useT } from '../../lib/usePrefs'
import { BackButton } from '../../ui/BackButton'
import { GrooveDetail } from '../../ui/GrooveDetail'
import { VoteButton } from '../../ui/VoteButton'
import { colors } from '../../ui/theme'

export default function CommunitySong() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t } = useT()
  const [groove, setGroove] = useState<(CommunityGroove & Pick<Draft, 'notes'>) | null>(null)
  const [gone, setGone] = useState(false)

  useEffect(() => { getCommunity(Number(id)).then(setGroove, () => setGone(true)) }, [id])

  if (!groove) return (
    <SafeAreaView style={styles.screen}>
      <BackButton />
      {gone ? <Text style={styles.sub}>{t('common.songError')}</Text> : <ActivityIndicator color={colors.accent} />}
    </SafeAreaView>
  )
  return (
    <GrooveDetail groove={groove} kicker={t(groove.status === 'selected' ? 'community.selected' : 'community.kicker')}
      by={t('community.by', { name: groove.credit_name })} from={{ submission_id: groove.id }}
      practice={() => router.push({ pathname: '/play/[id]', params: { id, source: 'community' } })}>
      <VoteButton groove={groove} large onChange={g => setGroove({ ...groove, votes: g.votes, voted: g.voted })} />
    </GrooveDetail>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 20 },
  sub: { color: colors.mute, fontSize: 15 },
})
