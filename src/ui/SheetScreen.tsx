import { router, useNavigation, usePreventRemove } from 'expo-router'
import type { ReactNode } from 'react'
import { Alert, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useT } from '../lib/usePrefs'
import { SheetPanel } from './SheetPanel'
import { colors } from './theme'

const back = () => (router.canGoBack() ? router.back() : router.replace('/'))

/** Écran modal présenté en feuille du bas (route en `transparentModal`) : on le ferme en le tirant vers le bas, en
 * touchant le fond ou par le retour Android. `dirty` : une saisie serait perdue, on demande avant de fermer. */
export function SheetScreen({ children, style, dirty = false }: { children: ReactNode; style?: StyleProp<ViewStyle>; dirty?: boolean }) {
  const insets = useSafeAreaInsets()
  const { t } = useT()
  const navigation = useNavigation()
  usePreventRemove(dirty, ({ data }) => Alert.alert(t('common.discardTitle'), t('common.discardText'), [
    { text: t('common.keep'), style: 'cancel' },
    { text: t('common.discard'), style: 'destructive', onPress: () => navigation.dispatch(data.action) },
  ]))
  return (
    <View style={styles.root}>
      <SheetPanel onClosed={back} held={dirty} style={[styles.sheet, { marginTop: insets.top + 8, paddingBottom: insets.bottom }]}>
        <View style={[styles.body, style]}>{children}</View>
      </SheetPanel>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  sheet: { flex: 1, backgroundColor: colors.bg, overflow: 'hidden' },
  body: { flex: 1, paddingHorizontal: 20, paddingBottom: 16, gap: 12 },
})
