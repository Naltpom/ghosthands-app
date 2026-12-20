import type { ReactNode } from 'react'
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated from 'react-native-reanimated'
import { useT } from '../lib/usePrefs'
import { colors } from './theme'
import { GRAB_H, useDragClose } from './useDragClose'

interface Props {
  onClosed: () => void
  children: ReactNode
  /** Titre et autres éléments de la bande du haut, qu'on tire aussi pour fermer. */
  head?: ReactNode
  style?: StyleProp<ViewStyle>
  scrim?: string
  /** Saisie en cours : la feuille ne part pas toute seule, `onClosed` demande d'abord. */
  held?: boolean
}

/** Fond assombri et feuille du bas : glisser la bande du haut vers le bas ou toucher le fond la ferment. Toucher la barre
 * ne fait rien ; un lecteur d'écran, qui ne peut pas glisser, l'active comme un bouton Fermer. */
export function SheetPanel({ onClosed, children, head, style, scrim = colors.scrim, held }: Props) {
  const { t } = useT()
  const drag = useDragClose(onClosed, held)
  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: scrim }, drag.backdrop]}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel={t('common.close')} onPress={drag.close} />
      </Animated.View>
      <Animated.View onLayout={e => drag.onLayout(e.nativeEvent.layout.height)} style={[styles.sheet, style, drag.panel]}>
        <GestureDetector gesture={drag.pan}>
          <View style={styles.grab}>
            <View style={styles.handleHit} accessible accessibilityRole="button" accessibilityLabel={t('common.close')}
              accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={e => { if (e.nativeEvent.actionName === 'activate') drag.close() }}>
              <View style={styles.handle} />
            </View>
            {head}
          </View>
        </GestureDetector>
        {children}
      </Animated.View>
    </>
  )
}

const styles = StyleSheet.create({
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, borderColor: colors.line },
  grab: { minHeight: GRAB_H, paddingBottom: 8, alignItems: 'center', gap: 4 },
  handleHit: { height: 28, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border },
})
