import * as Updates from 'expo-updates'
import { useEffect } from 'react'
import { AppState, Pressable, StyleSheet, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useT } from '../lib/usePrefs'
import { Icon } from '../ui/Icon'
import { colors } from '../ui/theme'

async function fetchIfAny(): Promise<void> {
  if (!Updates.isEnabled) return
  const check = await Updates.checkForUpdateAsync()
  if (check.isAvailable) await Updates.fetchUpdateAsync()
}

/** Mise à jour à distance téléchargée : bandeau discret en bas, un toucher recharge l'app dessus. */
export function UpdateBanner() {
  const { t } = useT()
  const insets = useSafeAreaInsets()
  const { isUpdatePending } = Updates.useUpdates()

  useEffect(() => {
    void fetchIfAny().catch(() => {})
    const sub = AppState.addEventListener('change', s => { if (s === 'active') void fetchIfAny().catch(() => {}) })
    return () => sub.remove()
  }, [])

  if (!isUpdatePending) return null
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('update.ready')} onPress={() => void Updates.reloadAsync()}
      style={({ pressed }) => [styles.banner, { bottom: insets.bottom + 72 }, pressed && { opacity: 0.85 }]}>
      <Icon name="retry" size={16} color={colors.bg} />
      <Text style={styles.text}>{t('update.ready')}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  banner: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 16,
    shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 6 },
  text: { color: colors.bg, fontWeight: '600', fontSize: 14 },
})
