import * as ImagePicker from 'expo-image-picker'
import { useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import { attachCapture, context, KINDS, myFeedback, sendFeedback, writeBack, type Feedback, type Kind } from '../../feedback/api'
import { Conversation, TextArea } from '../../feedback/ui'
import { LOCALES } from '../../lib/i18n'
import { useT } from '../../lib/usePrefs'
import { originScreen } from '../../telemetry/ScreenTracker'
import { Button } from '../../ui/Button'
import { KeyboardRoom } from '../../ui/KeyboardRoom'
import { SheetScroll } from '../../ui/SheetPanel'
import { SheetScreen } from '../../ui/SheetScreen'
import { colors, fonts } from '../../ui/theme'

/** Bug, idée ou autre, avec une capture facultative ; dessous, ses avis passés et leur discussion, placés en tête
 * si `mine` (ouverture par la notification d'une réponse). */
export default function FeedbackSheet() {
  const { t } = useT()
  const { song, mine: mineFirst } = useLocalSearchParams<{ song?: string; mine?: string }>()
  const [screen] = useState(originScreen)
  const [kind, setKind] = useState<Kind>('bug')
  const [text, setText] = useState('')
  const [capture, setCapture] = useState<ImagePicker.ImagePickerAsset | null>(null)
  const [note, setNote] = useState<{ title?: string; text: string } | null>(null)
  const [mine, setMine] = useState<Feedback[]>([])
  const [drafts, setDrafts] = useState<Record<number, string | null>>({})
  const setDraft = (id: number, text: string | null) => setDrafts(d => ({ ...d, [id]: text }))
  const load = useCallback(() => myFeedback().then(setMine, () => {}), [])
  useEffect(() => { void load() }, [load])

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8,
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible })
    if (!r.canceled) setCapture(r.assets[0])
  }
  const send = async () => {
    setNote(null)
    try {
      const id = await sendFeedback({ kind, body: text.trim(), screen, song })
      const attached = !capture || await attachCapture(id, capture.uri, capture.mimeType ?? 'image/jpeg').then(() => true, () => false)
      setText('')
      setCapture(null)
      setNote({ title: t('feedback.thanks'), text: t(attached ? 'feedback.thanksText' : 'feedback.noCapture') })
      await load()
    } catch { setNote({ text: t('common.error') }) }
  }
  const past = mine.length > 0 && (
    <>
      <Text style={styles.section} accessibilityRole="header">{t('feedback.mine')}</Text>
      {mine.map(f => <Mine key={f.id} f={f} draft={drafts[f.id] ?? null} onDraft={v => setDraft(f.id, v)}
        onSent={next => { setDraft(next.id, null); setMine(list => list.map(x => (x.id === next.id ? next : x))) }} />)}
    </>
  )

  return (
    <KeyboardRoom><SheetScreen dirty={[text, ...Object.values(drafts)].some(s => s?.trim())}>
      <SheetScroll contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {mineFirst && past}
        <Text style={styles.h1} accessibilityRole="header">{t('feedback.title')}</Text>
        <View style={styles.kinds}>
          {KINDS.map(k => <Button key={k} style={{ flex: 1 }} label={t(`feedback.${k}`)} kind={k === kind ? 'chipOn' : 'chip'} onPress={() => setKind(k)} />)}
        </View>
        <TextArea label={t(`feedback.ask.${kind}`)} value={text} onChangeText={v => { setText(v); setNote(null) }} style={{ minHeight: 120 }} />
        {capture && <Image source={{ uri: capture.uri }} style={styles.capture} accessibilityIgnoresInvertColors />}
        <Button kind="chip" label={t(capture ? 'feedback.captureRemove' : 'feedback.capture')} onPress={() => (capture ? setCapture(null) : pick())} />
        <Text style={styles.hint}>{t('feedback.context', { version: context.version, device: context.device })}</Text>
        {note && (
          <View style={styles.note} accessibilityLiveRegion="polite">
            {!!note.title && <Text style={styles.noteTitle}>{note.title}</Text>}
            <Text style={styles.body}>{note.text}</Text>
          </View>
        )}
        <Button label={t('feedback.send')} disabled={!text.trim()} onPress={() => send()} />
        {!mineFirst && past}
      </SheetScroll>
    </SheetScreen></KeyboardRoom>
  )
}

function Mine({ f, draft, onDraft, onSent }: { f: Feedback; draft: string | null; onDraft: (text: string | null) => void; onSent: (f: Feedback) => void }) {
  const { t, lang } = useT()
  const [failed, setFailed] = useState(false)
  const send = async (body: string) => {
    setFailed(false)
    try { onSent(await writeBack(f.id, body)) } catch { setFailed(true) }
  }
  const day = new Date(f.created_at).toLocaleDateString(LOCALES[lang], { day: 'numeric', month: 'short' })
  const scores = Object.values(f.ratings ?? {}).map(n => `${n}/5`).join(' · ')
  return (
    <View style={styles.card}>
      <View style={styles.line}>
        <Text style={styles.hint}>{t(`feedback.${f.kind}`)} · {day}</Text>
        <Text style={[styles.status, f.status === 'done' && { color: colors.free }]}>{t(`feedback.${f.status}`)}</Text>
      </View>
      <Text style={styles.body}>{[scores, f.body].filter(Boolean).join('\n')}</Text>
      <Conversation messages={f.messages} team={t('feedback.team')} author={t('feedback.you')} />
      {draft !== null ? (
        <>
          <TextArea label={t('feedback.replyHint')} value={draft} onChangeText={onDraft} autoFocus />
          {failed && <Text style={styles.error} accessibilityRole="alert">{t('common.error')}</Text>}
          <View style={styles.actions}>
            <Button kind="chipOn" label={t('feedback.send')} disabled={!draft.trim()} onPress={() => send(draft.trim())} />
            <Button kind="ghost" label={t('common.cancel')} onPress={() => onDraft(null)} />
          </View>
        </>
      ) : f.messages.some(m => m.team) && (
        <View style={styles.actions}><Button kind="chip" label={t('feedback.reply')} onPress={() => onDraft('')} /></View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  content: { gap: 14, paddingBottom: 16 },
  h1: { color: colors.strong, fontSize: 28, lineHeight: 32, fontFamily: fonts.title },
  kinds: { flexDirection: 'row', gap: 8 },
  capture: { width: 84, height: 150, borderRadius: 12, backgroundColor: colors.card },
  hint: { color: colors.mute, fontSize: 13, lineHeight: 18 },
  note: { gap: 4, padding: 14, borderRadius: 14, backgroundColor: colors.raised },
  noteTitle: { color: colors.free, fontSize: 16, fontWeight: '700' },
  section: { color: colors.mute, fontSize: 13, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase', marginTop: 10 },
  card: { gap: 8, padding: 16, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  status: { color: colors.text, fontSize: 13, fontWeight: '700' },
  body: { color: colors.text, fontSize: 15, lineHeight: 21 },
  actions: { flexDirection: 'row', gap: 8 },
  error: { color: colors.danger, fontSize: 14 },
})
