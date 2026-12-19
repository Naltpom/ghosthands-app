import { StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useT } from '../../lib/usePrefs'
import { BackButton } from '../../ui/BackButton'
import { Community } from '../../ui/Community'
import { ScreenTitle } from '../../ui/ScreenTitle'
import { colors } from '../../ui/theme'

/** Liste des partages de la communauté (plus votés, récents, élus), ouverte depuis la loupe du feed. */
export default function BrowseCommunity() {
  const { t } = useT()
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <BackButton />
      <ScreenTitle title={t('feed.browse')} />
      <Community />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 12, gap: 16 },
})
