import * as DocumentPicker from 'expo-document-picker'
import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import type { AudioRecorder } from 'react-native-audio-api'
import { SafeAreaView } from 'react-native-safe-area-context'
import { startRecording, stopRecording } from '../../create/recorder'
import { startImport, type Page } from '../../imports/api'
import { useImportJob } from '../../imports/useImportJob'
import { INSTRUMENTS } from '../../instruments'
import { ApiError } from '../../lib/api'
import type { Key } from '../../lib/i18n'
import { useT } from '../../lib/usePrefs'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { colors } from '../../ui/theme'

const KEYS = ['piano', 'guitare', 'violon'] as const
const MAX_SECONDS = 300
const ERRORS: Record<string, Key> = {
  unreadable: 'audio.unreadable', no_notes: 'audio.unreadable', invalid_files: 'import.tooBig', one_pdf: 'import.tooBig',
  import_running: 'import.busy', too_many_imports: 'import.limit', pro_required: 'compose.proOnly', too_many_compositions: 'compose.tooMany',
}
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export default function ImportAudio() {
  const { t } = useT()
  const [instrument, setInstrument] = useState<(typeof KEYS)[number]>('piano')
  const [title, setTitle] = useState('')
  const [file, setFile] = useState<(Page & { seconds?: number }) | null>(null)
  const [recorder, setRecorder] = useState<AudioRecorder | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [job, setJob] = useImportJob(error => setMessage(t(ERRORS[error] ?? 'import.failed')))
  const rec = useRef<AudioRecorder | null>(null)
  rec.current = recorder

  useEffect(() => () => { if (rec.current) void stopRecording(rec.current) }, [])

  const stop = async () => {
    const r = rec.current
    if (!r) return
    setRecorder(null)
    const out = await stopRecording(r).catch(() => null)
    if (out) setFile({ uri: out.uri, name: 'recording.m4a', type: 'audio/mp4', seconds: out.seconds })
    else setMessage(t('import.failed'))
  }

  useEffect(() => {
    if (!recorder) return
    const started = Date.now()
    const timer = setInterval(() => {
      const s = (Date.now() - started) / 1000
      setElapsed(s)
      if (s >= MAX_SECONDS) void stop()
    }, 250)
    return () => clearInterval(timer)
  }, [recorder])

  const record = async () => {
    setMessage(null)
    setFile(null)
    setElapsed(0)
    try {
      const r = await startRecording()
      if (r === 'denied') return setMessage(t('audio.micDenied'))
      setRecorder(r)
    } catch {
      setMessage(t('import.failed'))
    }
  }

  const pick = async () => {
    setMessage(null)
    const r = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true })
    if (r.canceled) return
    const a = r.assets[0]
    setFile({ uri: a.uri, name: a.name, type: a.mimeType?.startsWith('audio/') ? a.mimeType : 'audio/mpeg' })
    if (!title) setTitle(a.name.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 80))
  }

  const send = async () => {
    if (!file) return
    setSending(true)
    setMessage(null)
    try {
      setJob(await startImport([file], title.trim() || t('audio.defaultTitle'), instrument))
    } catch (e) {
      setMessage(t(e instanceof ApiError ? ERRORS[e.message] ?? 'import.failed' : 'import.failed'))
    }
    setSending(false)
  }

  if (job) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <ActivityIndicator color={colors.accent} size="large" />
        <Text style={styles.status} accessibilityLiveRegion="polite">{t(job.status === 'queued' ? 'import.waiting' : 'audio.listening')}</Text>
        <Text style={styles.sub}>{job.title}</Text>
        <Button label={t('common.close')} kind="ghost" onPress={() => router.back()} />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={{ alignItems: 'flex-end' }}><BackButton label={t('common.close')} glyph="×" /></View>
      <ScrollView contentContainerStyle={{ gap: 24, paddingBottom: 16 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 6 }}>
          <Text style={styles.h1} accessibilityRole="header">{t('audio.title')}</Text>
          <Text style={styles.sub}>{t('audio.intro')}</Text>
        </View>

        <View style={styles.group}>
          <Text style={styles.label}>{t('compose.instrument')}</Text>
          <View style={styles.row} accessibilityRole="radiogroup">
            {KEYS.map(k => <Button key={k} label={t(INSTRUMENTS[k].label)} kind={instrument === k ? 'chipOn' : 'chip'} style={{ flex: 1 }} onPress={() => setInstrument(k)} />)}
          </View>
        </View>

        <View style={styles.group}>
          {recorder ? (
            <Button label={t('audio.stop')} icon={<Icon name="stop" size={18} color={colors.bg} />} onPress={() => void stop()} />
          ) : (
            <Button label={t('audio.record')} icon={<Icon name="mic" size={18} color={colors.bg} />} onPress={() => void record()} />
          )}
          {recorder && <Text style={styles.live} accessibilityLiveRegion="polite">{t('audio.recording', { time: clock(elapsed) })}</Text>}
          <Button label={t('audio.file')} kind="chip" disabled={!!recorder} onPress={() => void pick()} />
          <Text style={styles.hint}>{t('audio.tips')}</Text>
        </View>

        {file && (
          <View style={[styles.row, styles.ready]}>
            <Text style={styles.readyText} accessibilityLiveRegion="polite" numberOfLines={1}>
              {file.seconds !== undefined ? t('audio.recorded', { time: clock(file.seconds) }) : t('audio.ready', { name: file.name })}
            </Text>
            <Button label={t('import.clear')} kind="ghost" onPress={() => setFile(null)} />
          </View>
        )}

        <View style={styles.group}>
          <Text style={styles.label} nativeID="audio-title">{t('compose.title')}</Text>
          <TextInput value={title} onChangeText={setTitle} placeholder={t('audio.defaultTitle')} placeholderTextColor={colors.mute}
            maxLength={80} accessibilityLabelledBy="audio-title" style={styles.input} returnKeyType="done" />
        </View>
        <Text style={styles.hint}>{t('audio.privacy')}</Text>
        {message && <Text style={styles.error} accessibilityRole="alert">{message}</Text>}
      </ScrollView>
      <Button label={t(sending ? 'import.sending' : 'audio.go')} disabled={sending || !file || !!recorder} onPress={() => void send()}
        icon={sending ? <ActivityIndicator color={colors.bg} /> : undefined} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 12 },
  center: { alignItems: 'center', justifyContent: 'center', gap: 16 },
  h1: { color: colors.strong, fontSize: 30, fontWeight: '700' },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 21 },
  status: { color: colors.strong, fontSize: 17, lineHeight: 24, textAlign: 'center', maxWidth: 320 },
  group: { gap: 10 },
  label: { color: colors.mute, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  live: { color: colors.accent, fontSize: 17, fontWeight: '700', fontVariant: ['tabular-nums'], textAlign: 'center' },
  hint: { color: colors.mute, fontSize: 13, lineHeight: 19 },
  ready: { justifyContent: 'space-between', backgroundColor: colors.card, borderRadius: 14, paddingLeft: 14, paddingVertical: 4 },
  readyText: { color: colors.strong, fontSize: 15, fontWeight: '600', flex: 1 },
  input: { height: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, color: colors.strong,
    paddingHorizontal: 14, fontSize: 17 },
  error: { color: '#FCA5A5', fontSize: 14 },
})
