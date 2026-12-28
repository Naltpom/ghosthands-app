import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useCountSheet } from './openSheets'
import { SheetPanel } from './SheetPanel'

interface Props {
  open: boolean
  onClose: () => void
  /** Fin de l'animation de fermeture (iOS). */
  onDismiss?: () => void
  children: ReactNode
  head?: ReactNode
  style?: StyleProp<ViewStyle>
  scrim?: string
}

/** Feuille du bas posée sur l'écran courant, qui reste visible au-dessus ; le retour Android la ferme aussi. */
export function ModalSheet({ open, onClose, onDismiss, children, style, ...rest }: Props) {
  const insets = useSafeAreaInsets()
  useCountSheet(open)
  return (
    <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose} onDismiss={onDismiss}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {open && (
          <SheetPanel onClosed={onClose} style={[styles.sheet, { paddingBottom: insets.bottom + 16 }, style]} {...rest}>
            <View style={styles.body}>{children}</View>
          </SheetPanel>
        )}
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: '90%', paddingHorizontal: 20 },
  body: { flexShrink: 1 },
})
