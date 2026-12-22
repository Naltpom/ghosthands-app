import { router, useNavigation, usePreventRemove } from 'expo-router'
import type { ReactNode } from 'react'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useT } from '../lib/usePrefs'
import { SheetPanel } from './SheetPanel'
import { colors } from './theme'
import { confirm } from './dialog'

const back = () => (router.canGoBack() ? router.back() : router.replace('/'))

/** Écran modal présenté en feuille du bas (route en `transparentModal`) : on le ferme en le tirant vers le bas, en
 * touchant le fond ou par le retour Android. `dirty` : une saisie serait perdue, on demande avant de fermer. */
export function SheetScreen({ children, style, dirty = false }: { children: ReactNode; style?: StyleProp<ViewStyle>; dirty?: boolean }) {
  const insets = useSafeAreaInsets()
  const { t } = useT()
  const navigation = useNavigation()
  usePreventRemove(dirty, ({ data }) => {
    void confirm({ title: t('common.discardTitle'), text: t('common.discardText'), label: t('common.discard'), danger: true })
      .then(ok => { if (ok) navigation.dispatch(data.action) })
  })
  return (
    <View style={styles.root}>
      <SheetPanel onClosed={back} held={dirty} style={[styles.sheet, { paddingBottom: insets.bottom }]}>
        <View style={[styles.body, style]}>{children}</View>
      </SheetPanel>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: { height: '90%', backgroundColor: colors.bg, overflow: 'hidden' },
  body: { flex: 1, paddingHorizontal: 20, paddingBottom: 16, gap: 12 },
})
