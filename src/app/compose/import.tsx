import * as DocumentPicker from 'expo-document-picker'
import * as ImagePicker from 'expo-image-picker'
import { router } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native'
import { SheetScroll } from '../../ui/SheetPanel'
import { startImport, type Page } from '../../imports/api'
import { useImportJob } from '../../imports/useImportJob'
import { INSTRUMENTS } from '../../instruments'
import { ApiError } from '../../lib/api'
import type { Key } from '../../lib/i18n'
import { useSession } from '../../lib/session'
import { useT } from '../../lib/usePrefs'
import { SheetScreen } from '../../ui/SheetScreen'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { colors } from '../../ui/theme'

const KEYS = ['piano', 'guitare', 'violon'] as const
const MAX_PAGES = 8
const ERRORS: Record<string, Key> = {
  unreadable: 'import.unreadable', no_notes: 'import.unreadable', invalid_files: 'import.tooBig', one_pdf: 'import.tooBig',
  import_running: 'import.busy', too_many_imports: 'import.limit', pro_required: 'compose.proOnly', too_many_compositions: 'compose.tooMany',
}

export default function ImportScore() {
  const { t } = useT()
  const { entitlement } = useSession()
  const [instrument, setInstrument] = useState<(typeof KEYS)[number]>('piano')
  const [title, setTitle] = useState('')
  const [pages, setPages] = useState<Page[]>([])
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [job, setJob] = useImportJob(error => setMessage(t(ERRORS[error] ?? 'import.failed')))

  const addImages = (assets: ImagePicker.ImagePickerAsset[]) =>
    setPages(p => [...p.filter(x => x.type !== 'application/pdf'), ...assets.map((a, i) => ({
      uri: a.uri, name: a.fileName ?? `page${p.length + i + 1}.jpg`, type: a.mimeType === 'image/png' ? 'image/png' as const : 'image/jpeg' as const,
    }))].slice(0, MAX_PAGES))

  const camera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync()
    if (!perm.granted) return setMessage(t('import.cameraDenied'))
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 })
    if (!r.canceled) addImages(r.assets)
  }
  const gallery = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, allowsMultipleSelection: true,
      selectionLimit: MAX_PAGES, orderedSelection: true })
    if (!r.canceled) addImages(r.assets)
  }
  const pdf = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true })
    if (!r.canceled) {
      const a = r.assets[0]
      setPages([{ uri: a.uri, name: a.name, type: 'application/pdf' }])
      if (!title) setTitle(a.name.replace(/\.pdf$/i, ''))
    }
  }

  const send = async () => {
    setSending(true)
    setMessage(null)
    try {
      setJob(await startImport(pages, title.trim(), instrument))
    } catch (e) {
      setMessage(t(e instanceof ApiError ? ERRORS[e.message] ?? 'import.failed' : 'import.failed'))
    }
    setSending(false)
  }

  const isPdf = pages[0]?.type === 'application/pdf'
  if (job) {
    return (
      <SheetScreen style={[styles.screen, styles.center]}>
        <ActivityIndicator color={colors.accent} size="large" />
        <Text style={styles.status} accessibilityLiveRegion="polite">{t(job.status === 'queued' ? 'import.waiting' : 'import.reading')}</Text>
        <Text style={styles.sub}>{job.title}</Text>
        <Button label={t('common.close')} kind="ghost" onPress={() => router.back()} />
      </SheetScreen>
    )
  }

  return (
    <SheetScreen style={styles.screen} dirty={!sending && (pages.length > 0 || !!title.trim())}>
      <SheetScroll contentContainerStyle={{ gap: 24, paddingBottom: 16 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 6 }}>
          <Text style={styles.h1} accessibilityRole="header">{t('import.title')}</Text>
          <Text style={styles.sub}>{t('import.intro')}</Text>
          {!entitlement.pro && <Text style={styles.sub}>{t('import.preview')}</Text>}
        </View>

        <View style={styles.group}>
          <Text style={styles.label}>{t('compose.instrument')}</Text>
          <View style={styles.row} accessibilityRole="radiogroup">
            {KEYS.map(k => <Button key={k} label={t(INSTRUMENTS[k].label)} kind={instrument === k ? 'chipOn' : 'chip'} style={{ flex: 1 }} onPress={() => setInstrument(k)} />)}
          </View>
        </View>

        <View style={styles.group}>
          <View style={styles.row}>
            <Button label={t('import.camera')} icon={<Icon name="camera" size={18} color={colors.bg} />} style={{ flex: 1 }}
              disabled={isPdf ? false : pages.length >= MAX_PAGES} onPress={() => void camera()} />
          </View>
          <View style={styles.row}>
            <Button label={t('import.gallery')} kind="chip" style={{ flex: 1 }} onPress={() => void gallery()} />
            <Button label={t('import.pdf')} kind="chip" style={{ flex: 1 }} onPress={() => void pdf()} />
          </View>
          <Text style={styles.hint}>{t('import.tips')}</Text>
        </View>

        {pages.length > 0 && (
          <View style={[styles.row, styles.ready]}>
            <Text style={styles.readyText} accessibilityLiveRegion="polite">
              {isPdf ? t('import.pdfReady', { name: pages[0].name }) : pages.length > 1 ? t('import.pages', { n: pages.length }) : t('import.page1')}
            </Text>
            <Button label={t('import.clear')} kind="ghost" onPress={() => setPages([])} />
          </View>
        )}

        <View style={styles.group}>
          <Text style={styles.label} nativeID="import-title">{t('compose.title')}</Text>
          <TextInput value={title} onChangeText={setTitle} placeholder={t('compose.titleHint')} placeholderTextColor={colors.mute}
            maxLength={80} accessibilityLabelledBy="import-title" style={styles.input} returnKeyType="done" />
        </View>
        <Text style={styles.hint}>{t('import.privacy')}</Text>
        {message && <Text style={styles.error} accessibilityRole="alert">{message}</Text>}
      </SheetScroll>
      <Button label={t(sending ? 'import.sending' : 'import.go')} disabled={sending || !pages.length} onPress={() => void send()}
        icon={sending ? <ActivityIndicator color={colors.bg} /> : undefined} />
    </SheetScreen>
  )
}

const styles = StyleSheet.create({
  screen: { gap: 12 },
  center: { alignItems: 'center', justifyContent: 'center', gap: 16 },
  h1: { color: colors.strong, fontSize: 30, fontWeight: '700' },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 21, textAlign: 'left' },
  status: { color: colors.strong, fontSize: 17, lineHeight: 24, textAlign: 'center', maxWidth: 320 },
  group: { gap: 10 },
  label: { color: colors.mute, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  hint: { color: colors.mute, fontSize: 13, lineHeight: 19 },
  ready: { justifyContent: 'space-between', backgroundColor: colors.card, borderRadius: 14, paddingLeft: 14, paddingVertical: 4 },
  readyText: { color: colors.strong, fontSize: 15, fontWeight: '600', flex: 1 },
  input: { height: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, color: colors.strong,
    paddingHorizontal: 14, fontSize: 17 },
  error: { color: '#FCA5A5', fontSize: 14 },
})
