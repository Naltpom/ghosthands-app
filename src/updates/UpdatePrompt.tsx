import { useSegments } from 'expo-router'
import * as Updates from 'expo-updates'
import { useEffect, useState } from 'react'
import { AppState, Modal, Platform, StyleSheet, Text, View } from 'react-native'
import { FullWindowOverlay } from 'react-native-screens'
import { useT } from '../lib/usePrefs'
import { screenName } from '../telemetry/queue'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { useSheetOpen } from '../ui/openSheets'
import { colors, fonts } from '../ui/theme'
import { canInterrupt } from './interrupt'

async function fetchIfAny(): Promise<void> {
  if (!Updates.isEnabled) return
  const check = await Updates.checkForUpdateAsync()
  if (check.isAvailable) await Updates.fetchUpdateAsync()
}

/** Mise à jour à distance téléchargée : fenêtre au centre, sans autre issue que recharger. Elle attend la fin d'une
 * partie, d'une saisie ou d'un achat. Si le rechargement échoue elle se retire, pour ne pas enfermer dans l'app. */
export function UpdatePrompt() {
  const { isUpdatePending } = Updates.useUpdates()
  const screen = screenName(useSegments())
  const sheetOpen = useSheetOpen()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    void fetchIfAny().catch(() => {})
    const sub = AppState.addEventListener('change', s => { if (s === 'active') void fetchIfAny().catch(() => {}) })
    return () => sub.remove()
  }, [])

  if (!isUpdatePending || failed || sheetOpen || !canInterrupt(screen)) return null
  const card = <ReloadCard onReload={() => Updates.reloadAsync().catch(() => setFailed(true))} />
  // iOS refuse un second Modal tant qu'un autre est affiché ou se ferme ; cette vue passe devant tout.
  if (Platform.OS === 'ios') return <FullWindowOverlay unstable_accessibilityContainerViewIsModal>{card}</FullWindowOverlay>
  return <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={() => {}}>{card}</Modal>
}

function ReloadCard({ onReload }: { onReload: () => Promise<void> }) {
  const { t } = useT()
  return (
    <View style={styles.backdrop}>
      <View style={styles.card} accessibilityViewIsModal>
        <View style={styles.badge}><Icon name="retry" size={26} color={colors.accent} /></View>
        <Text style={styles.title} accessibilityRole="header">{t('update.title')}</Text>
        <Text style={styles.body}>{t('update.body')}</Text>
        <Button label={t('update.reload')} onPress={onReload} style={styles.button} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.scrim, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 400, backgroundColor: colors.card, borderRadius: 24, padding: 24, gap: 12, alignItems: 'center',
    borderWidth: 1, borderColor: colors.border },
  badge: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.strong, fontSize: 22, fontFamily: fonts.title, textAlign: 'center' },
  body: { color: colors.mute, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  button: { alignSelf: 'stretch', marginTop: 8 },
})
