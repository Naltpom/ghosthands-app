import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { SharedGroove } from '../../lib/compose'
import { getShared } from '../../lib/compositions'
import { useT } from '../../lib/usePrefs'
import { BackButton } from '../../ui/BackButton'
import { GrooveDetail } from '../../ui/GrooveDetail'
import { colors } from '../../ui/theme'

export default function Shared() {
  const { token } = useLocalSearchParams<{ token: string }>()
  const { t } = useT()
  const [groove, setGroove] = useState<SharedGroove | null>(null)
  const [gone, setGone] = useState(false)

  useEffect(() => { getShared(token).then(setGroove, () => setGone(true)) }, [token])

  if (!groove) return (
    <SafeAreaView style={styles.screen}>
      <BackButton />
      {gone ? <Text style={styles.sub}>{t('share.gone')}</Text> : <ActivityIndicator color={colors.accent} />}
    </SafeAreaView>
  )
  return <GrooveDetail groove={groove} kicker={t('share.kicker')} from={{ token }}
    practice={() => router.push({ pathname: '/play/[id]', params: { id: token, source: 'shared' } })} />
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 20 },
  sub: { color: colors.mute, fontSize: 15 },
})
