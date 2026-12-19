import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import Animated, { SlideInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useT } from '../lib/usePrefs'
import { colors, fonts } from '../ui/theme'

interface Props { open: boolean; title: string; onClose: () => void; children: ReactNode; tall?: boolean }

/** Feuille du bas du feed (commentaires, « aimé par », plus) : la carte continue de jouer au-dessus. */
export function FeedSheet({ open, title, onClose, children, tall }: Props) {
  const { t } = useT()
  const insets = useSafeAreaInsets()
  return (
    <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={styles.backdrop} accessibilityLabel={t('social.close')} onPress={onClose} />
        {open && (
          <Animated.View entering={SlideInDown.duration(220)}
            style={[styles.sheet, tall && styles.tall, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.handle} />
            <Text style={styles.title} accessibilityRole="header">{title}</Text>
            <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">{children}</ScrollView>
          </Animated.View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(2, 6, 12, 0.45)' },
  sheet: { maxHeight: '70%', backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    borderTopWidth: 1, borderColor: colors.line, paddingHorizontal: 20, gap: 12 },
  tall: { height: '70%' },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: 10 },
  body: { gap: 8, paddingBottom: 8 },
  title: { color: colors.strong, fontSize: 18, fontFamily: fonts.title, textAlign: 'center' },
})
