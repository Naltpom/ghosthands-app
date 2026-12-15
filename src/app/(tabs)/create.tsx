import { StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useT } from '../../lib/usePrefs'
import { MySongs } from '../../ui/MySongs'
import { ScreenTitle } from '../../ui/ScreenTitle'
import { colors } from '../../ui/theme'

export default function CreateTab() {
  const { t } = useT()
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScreenTitle title={t('compose.tabMine')} />
      <MySongs />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 12, gap: 16 },
})
