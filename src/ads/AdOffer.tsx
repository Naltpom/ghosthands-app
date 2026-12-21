import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { colors } from '../ui/theme'
import { claimTestReward, getAdState, type AdState } from './api'
import { customData, waitFor, type Reward } from './reward'
import { adsAvailable, showRewarded } from './sdk'

/** Bouton « regarder une pub » d'un compte gratuit connecté : rien sans le SDK, sans compte ou abonné. `granted`
 * relit ce que la pub a ouvert et rend null tant que l'API ne l'a pas reçu de Google. */
export function AdOffer<T>({ reward, label, granted, onGranted }: {
  reward: Reward; label: string; granted: () => Promise<T | null>; onGranted: (value: T) => void
}) {
  const { user, entitlement } = useSession()
  const { t } = useT()
  const [state, setState] = useState<AdState | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const uid = user?.id
  const eligible = uid !== undefined && !entitlement.plan && !entitlement.pro && adsAvailable()

  useEffect(() => { if (eligible) getAdState().then(setState, () => {}) }, [eligible])
  if (!eligible || !state) return null
  const id = uid

  const watch = async () => {
    setBusy(true)
    setNote(null)
    try {
      const watched = await showRewarded(reward, id, state.test)
      if (watched !== 'earned') return setNote(t(watched === 'closed' ? 'ads.notWatched' : 'ads.unavailable'))
      if (state.test) await claimTestReward(customData(reward)).catch(() => {})
      const value = await waitFor(granted)
      if (value === null) setNote(t('ads.late'))
      else onGranted(value)
    } finally {
      setBusy(false)
      getAdState().then(setState, () => {})
    }
  }

  return (
    <View style={styles.box}>
      <Button label={label} kind="outline" disabled={busy || state.left === 0} onPress={() => void watch()}
        icon={<Icon name="video" size={18} color={colors.text} />} />
      <Text style={styles.sub}>{note ?? (state.left ? t('ads.left', { n: state.left }) : t('ads.none'))}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  box: { gap: 6 },
  sub: { color: colors.mute, fontSize: 13, textAlign: 'center' },
})
