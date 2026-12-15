import { StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useT } from '../../lib/usePrefs'
import { Community } from '../../ui/Community'
import { ScreenTitle } from '../../ui/ScreenTitle'
import { colors } from '../../ui/theme'

export default function CommunityTab() {
  const { t } = useT()
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScreenTitle title={t('tabs.community')} />
      <Community />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 12, gap: 16 },
})
