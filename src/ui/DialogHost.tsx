import { useEffect, useRef, useState } from 'react'
import { Platform, StyleSheet, Text, View } from 'react-native'
import { useT } from '../lib/usePrefs'
import { Button } from './Button'
import { setDialogHost, type DialogRequest } from './dialog'
import { Icon } from './Icon'
import { ModalSheet } from './ModalSheet'
import { SheetScroll } from './SheetPanel'
import { colors, fonts } from './theme'

const ICON_TINT = { primary: colors.bg, outline: colors.text, danger: colors.danger } as const

/** Seule modale de question de l'app, montée une fois à la racine. */
export function DialogHost() {
  const { t } = useT()
  const [req, setReq] = useState<DialogRequest | null>(null)
  const pending = useRef<((choice: number | null) => void) | null>(null)
  const closing = useRef<(() => void) | null>(null)

  const dismissed = () => {
    const answer = closing.current
    closing.current = null
    answer?.()
  }

  useEffect(() => {
    setDialogHost(next => new Promise(resolve => {
      dismissed()
      pending.current?.(null)
      pending.current = resolve
      setReq(next)
    }))
    return () => setDialogHost(null)
  }, [])

  // iOS ne présente pas d'autre écran modal tant que celui-ci se ferme : la réponse attend sa disparition.
  const close = (picked: number | null) => {
    const resolve = pending.current
    pending.current = null
    setReq(null)
    closing.current = () => resolve?.(picked)
    if (Platform.OS !== 'ios') dismissed()
  }

  const actions = req?.actions
  return (
    <ModalSheet open={!!req} onClose={() => close(null)} onDismiss={dismissed}>
      {req && (
        <SheetScroll contentContainerStyle={styles.content}>
          {req.icon && <View style={styles.badge}><Icon name={req.icon} size={26} color={actions?.some(a => a.tone === 'danger') ? colors.danger : colors.accent} /></View>}
          <Text style={styles.title} accessibilityRole="header">{req.title}</Text>
          {!!req.text && <Text style={styles.text}>{req.text}</Text>}
          <View style={styles.actions}>
            {actions?.map((a, i) => {
              const tone = a.tone ?? 'outline'
              return (
                <Button key={i} label={a.label} kind={tone} onPress={() => close(i)}
                  icon={a.icon && <Icon name={a.icon} size={20} color={ICON_TINT[tone]} />} />
              )
            })}
            <Button kind="ghost" label={t(actions ? 'common.cancel' : 'common.done')} onPress={() => close(null)} />
          </View>
        </SheetScroll>
      )}
    </ModalSheet>
  )
}

const styles = StyleSheet.create({
  content: { gap: 12 },
  badge: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.strong, fontSize: 22, fontFamily: fonts.title },
  text: { color: colors.mute, fontSize: 14, lineHeight: 20 },
  actions: { gap: 10, marginTop: 4 },
})
