import type { ReactNode } from 'react'
import { StyleSheet, Text } from 'react-native'
import { SheetScroll } from '../ui/SheetPanel'
import { ModalSheet } from '../ui/ModalSheet'
import { colors, fonts } from '../ui/theme'

interface Props { open: boolean; title: string; onClose: () => void; children: ReactNode; tall?: boolean }

/** Feuille du bas du feed (commentaires, « aimé par », plus) : la carte continue de jouer au-dessus. */
export function FeedSheet({ open, title, onClose, children, tall }: Props) {
  return (
    <ModalSheet open={open} onClose={onClose} scrim="rgba(2, 6, 12, 0.45)" style={[styles.sheet, tall && styles.tall]}
      head={<Text style={styles.title} accessibilityRole="header">{title}</Text>}>
      <SheetScroll contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">{children}</SheetScroll>
    </ModalSheet>
  )
}

const styles = StyleSheet.create({
  sheet: { maxHeight: '70%' },
  tall: { height: '70%' },
  body: { gap: 8, paddingBottom: 8 },
  title: { color: colors.strong, fontSize: 18, fontFamily: fonts.title, textAlign: 'center' },
})
