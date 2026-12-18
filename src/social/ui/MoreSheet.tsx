import { useEffect, useState, type ReactNode } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import Animated, { SlideInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useT } from '../../lib/usePrefs'
import { Button } from '../../ui/Button'
import { Icon, type IconName } from '../../ui/Icon'
import { colors, fonts } from '../../ui/theme'
import { block, report } from '../api'
import { MOTIVES_BY_KIND, type Motive, type ReportKind } from '../types'
import { setMoreHost, type MoreRequest } from './more'

type Step = 'menu' | 'delete' | 'report' | 'reported' | 'block'

const KIND_LABEL = { post: 'social.morePost', image: 'social.moreImage', comment: 'social.moreComment', message: 'social.moreMessage', profile: 'social.moreProfile' } as const

function Row({ icon, label, danger, onPress }: { icon: IconName; label: string; danger?: boolean; onPress: () => void }) {
  const color = danger ? colors.danger : colors.text
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.rowIcon}><Icon name={icon} size={20} color={color} /></View>
      <Text style={[styles.rowText, { color }]}>{label}</Text>
    </Pressable>
  )
}

function DangerButton({ label, disabled, onPress }: { label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.danger, disabled && styles.disabled, pressed && styles.pressed]}>
      <Text style={styles.dangerText}>{label}</Text>
    </Pressable>
  )
}

/** Feuille « Plus » d'un contenu (supprimer, signaler avec un motif, bloquer), au style de l'app plutôt que l'alerte du système. */
export function MoreSheetHost() {
  const { t } = useT()
  const insets = useSafeAreaInsets()
  const [req, setReq] = useState<MoreRequest | null>(null)
  const [step, setStep] = useState<Step>('menu')
  const [motive, setMotive] = useState<Motive | null>(null)
  const [kind, setKind] = useState<ReportKind>('post')
  const [other, setOther] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    setMoreHost(r => { setReq(r); setKind(r.target.kind); setStep('menu'); setMotive(null); setOther(''); setBusy(false); setError(false) })
    return () => setMoreHost(null)
  }, [])

  const close = () => setReq(null)
  const target = req?.target
  const handle = target?.handle ?? null
  const canBlock = !!handle && !target?.mine
  const ready = motive !== null && (motive !== 'other' || other.trim().length >= 3)

  const act = async (fn: () => Promise<unknown>, after: () => void) => {
    setBusy(true); setError(false)
    try { await fn(); after() } catch { setError(true) } finally { setBusy(false) }
  }
  const go = (s: Step) => { setError(false); setStep(s) }

  const sendReport = () => target && motive && act(
    () => report(kind, kind === 'profile' ? handle ?? '' : target.id ?? 0, motive, motive === 'other' ? other.trim() : ''),
    () => setStep('reported'))
  const doBlock = () => handle && act(() => block(handle), () => { const done = req?.onBlocked; close(); done?.() })
  const doDelete = () => req?.onDelete && act(async () => { await req.onDelete?.() }, close)

  let body: ReactNode = null
  if (target && step === 'menu') {
    body = (
      <>
        <Text style={styles.kicker}>{t(KIND_LABEL[target.kind])}{handle ? ` · @${handle}` : ''}</Text>
        <View style={styles.group}>
          {req?.onDelete && <Row icon="trash" label={t('social.delete')} danger onPress={() => go('delete')} />}
          {!target.mine && <Row icon="flag" label={t(target.image ? 'social.reportSong' : 'social.report')} onPress={() => { setKind(target.kind); setMotive(null); go('report') }} />}
          {!target.mine && target.image && <Row icon="flag" label={t('social.reportImage')} onPress={() => { setKind('image'); setMotive(null); go('report') }} />}
          {canBlock && <Row icon="block" label={t('social.block', { handle: handle! })} danger onPress={() => go('block')} />}
        </View>
        <Button kind="ghost" label={t('social.cancel')} onPress={close} />
      </>
    )
  } else if (step === 'delete') {
    body = (
      <>
        <Text style={styles.title}>{t('social.deleteConfirm')}</Text>
        <DangerButton label={t('social.delete')} disabled={busy} onPress={() => void doDelete()} />
        <Button kind="ghost" label={t('social.cancel')} onPress={close} />
      </>
    )
  } else if (step === 'report') {
    body = (
      <>
        <Text style={styles.title}>{t('social.reportTitle')}</Text>
        <Text style={styles.text}>{t('social.reportText')}</Text>
        <View style={styles.group} accessibilityRole="radiogroup">
          {MOTIVES_BY_KIND[kind].map(m => {
            const on = motive === m
            return (
              <Pressable key={m} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setMotive(m)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                <Text style={[styles.rowText, { flex: 1 }]}>{t(kind === 'post' && m === 'sexual' ? 'social.motive.drawing' : `social.motive.${m}`)}</Text>
                <View style={[styles.radio, on && styles.radioOn]}>{on && <Icon name="check" size={14} color={colors.bg} />}</View>
              </Pressable>
            )
          })}
        </View>
        {motive === 'other' && (
          <TextInput value={other} onChangeText={setOther} placeholder={t('social.reportOther')} placeholderTextColor={colors.mute}
            accessibilityLabel={t('social.reportOther')} style={styles.input} maxLength={300} multiline autoFocus />
        )}
        <Button label={t('social.reportSend')} disabled={!ready || busy} onPress={() => void sendReport()} />
        <Button kind="ghost" label={t('social.cancel')} onPress={close} />
      </>
    )
  } else if (step === 'reported') {
    body = (
      <>
        <View style={styles.done}><Icon name="check" size={28} color={colors.free} /></View>
        <Text style={[styles.title, styles.center]}>{t('social.reported')}</Text>
        {canBlock && <Text style={[styles.text, styles.center]}>{t('social.reportedText')}</Text>}
        {canBlock && <DangerButton label={t('social.block', { handle: handle! })} onPress={() => go('block')} />}
        <Button kind="ghost" label={t('social.close')} onPress={close} />
      </>
    )
  } else if (step === 'block' && handle) {
    body = (
      <>
        <Text style={styles.title}>{t('social.blockTitle', { handle })}</Text>
        <Text style={styles.text}>{t('social.blockText')}</Text>
        <DangerButton label={t('social.block', { handle })} disabled={busy} onPress={() => void doBlock()} />
        <Button kind="ghost" label={t('social.cancel')} onPress={close} />
      </>
    )
  }

  return (
    <Modal visible={!!req} transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={styles.backdrop} accessibilityLabel={t('social.close')} onPress={close} />
        {req && (
          <Animated.View entering={SlideInDown.duration(220)} style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.handle} />
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bounces={false}>
              {body}
              {error && <Text style={[styles.error, styles.center]} accessibilityLiveRegion="polite">{t('common.error')}</Text>}
            </ScrollView>
          </Animated.View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(2, 6, 12, 0.65)' },
  sheet: { maxHeight: '88%', backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    borderTopWidth: 1, borderColor: colors.line, paddingHorizontal: 20 },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: 10, marginBottom: 14 },
  content: { gap: 12 },
  kicker: { color: colors.mute, fontSize: 13, fontWeight: '600', letterSpacing: 0.3 },
  title: { color: colors.strong, fontSize: 20, fontFamily: fonts.title },
  text: { color: colors.mute, fontSize: 14, lineHeight: 20 },
  center: { textAlign: 'center' },
  group: { backgroundColor: colors.raised, borderRadius: 16, overflow: 'hidden' },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowIcon: { width: 24, alignItems: 'center' },
  rowText: { color: colors.text, fontSize: 16, fontWeight: '500' },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  input: { minHeight: 80, maxHeight: 140, backgroundColor: colors.raised, borderRadius: 14, borderWidth: 1, borderColor: colors.border,
    color: colors.text, fontSize: 15, padding: 12, textAlignVertical: 'top' },
  danger: { minHeight: 52, borderRadius: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.danger },
  dangerText: { color: colors.danger, fontSize: 16, fontWeight: '600' },
  done: { alignSelf: 'center', width: 56, height: 56, borderRadius: 28, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center' },
  error: { color: colors.danger, fontSize: 14 },
})
