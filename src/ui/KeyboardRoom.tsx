import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Platform } from 'react-native'

/** Écran entier qui laisse la place au clavier sur Android ; sur iPhone, c'est la liste qui le fait par
 * `automaticallyAdjustKeyboardInsets`. */
export function KeyboardRoom({ children }: { children: ReactNode }) {
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'android' ? 'padding' : undefined}>{children}</KeyboardAvoidingView>
}
