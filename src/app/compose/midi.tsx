import * as DocumentPicker from 'expo-document-picker'
import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { midiDraft, readMidi, suggest, type MidiSong } from '../../create/midi'
import { INSTRUMENT_KEYS, INSTRUMENTS, type InstrumentKey } from '../../instruments'
import { ApiError } from '../../lib/api'
import { MAX_BARS } from '../../lib/compose'
import { createComposition } from '../../lib/compositions'
import type { Key } from '../../lib/i18n'
import { useT } from '../../lib/usePrefs'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { colors } from '../../ui/theme'

type Role = 'off' | 'right' | 'left'
const ROLES: Record<InstrumentKey, [Role, Key][]> = {
  piano: [['off', 'midi.off'], ['right', 'midi.right'], ['left', 'midi.left']],
  guitare: [['off', 'midi.off'], ['right', 'midi.melody'], ['left', 'midi.bass']],
  violon: [['off', 'midi.off'], ['right', 'midi.on']],
  batterie: [['off', 'midi.off'], ['right', 'midi.on']],
}

export default function ImportMidi() {
  const { t } = useT()
  const [song, setSong] = useState<MidiSong | null>(null)
  const [instrument, setInstrument] = useState<InstrumentKey>('piano')
  const [roles, setRoles] = useState<Record<number, Role>>({})
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const pick = async () => {
    setMessage(null)
    const r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true })
    if (r.canceled) return
    const asset = r.assets[0]
    try {
      const parsed = readMidi(new Uint8Array(await (await fetch(asset.uri)).arrayBuffer()))
      const choice = suggest(parsed)
      if (!choice) return setMessage(t('midi.empty'))
      setSong(parsed)
      setInstrument(choice.instrument)
      setRoles(Object.fromEntries([...choice.right.map(id => [id, 'right']), ...choice.left.map(id => [id, 'left'])]))
      setTitle(asset.name.replace(/\.(mid|midi|kar)$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 80))
    } catch {
      setMessage(t('midi.invalid'))
    }
  }

  const handed = ROLES[instrument].length === 3
  const roleOf = (id: number): Role => (!handed && roles[id] === 'left' ? 'right' : roles[id] ?? 'off')
  const choice = useMemo(() => {
    const ids = (role: Role) => (song?.voices ?? []).map(v => v.id).filter(id => roleOf(id) === role)
    return { instrument, right: ids('right'), left: ids('left') }
  }, [song, instrument, roles])
  const draft = useMemo(() => (song && choice.right.length + choice.left.length ? midiDraft(song, choice, title.trim() || t('compose.untitled')) : null),
    [song, choice, title, t])

  const create = async () => {
    if (!draft) return setMessage(t('midi.none'))
    setBusy(true)
    setMessage(null)
    try {
      const c = await createComposition(draft)
      router.replace(`/compose/${c.id}`)
    } catch (e) {
      setMessage(t(e instanceof ApiError && e.status === 403 ? 'compose.proOnly'
        : e instanceof ApiError && e.status === 409 ? 'compose.tooMany' : 'compose.createError'))
      setBusy(false)
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={{ alignItems: 'flex-end' }}><BackButton label={t('common.close')} glyph="×" /></View>
      <ScrollView contentContainerStyle={{ gap: 24, paddingBottom: 16 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 6 }}>
          <Text style={styles.h1} accessibilityRole="header">{t('midi.title')}</Text>
          <Text style={styles.sub}>{t('midi.intro')}</Text>
        </View>
        <Button label={t(song ? 'midi.other' : 'midi.pick')} kind={song ? 'chip' : undefined}
          icon={<Icon name="note" size={18} color={song ? colors.text : colors.bg} />} onPress={() => void pick()} />

        {song && (
          <>
            <View style={styles.group}>
              <Text style={styles.label}>{t('compose.instrument')}</Text>
              <View style={styles.wrap} accessibilityRole="radiogroup">
                {INSTRUMENT_KEYS.map(k => (
                  <Button key={k} label={t(INSTRUMENTS[k].label)} kind={instrument === k ? 'chipOn' : 'chip'} onPress={() => setInstrument(k)} />
                ))}
              </View>
            </View>

            <View style={styles.group}>
              <Text style={styles.label}>{t('midi.tracks')}</Text>
              {song.voices.map(v => (
                <View key={v.id} style={styles.track}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.trackName} numberOfLines={1}>{v.name || t('midi.track', { n: v.id + 1 })}</Text>
                    <Text style={styles.trackSub}>{t('midi.notes', { n: v.notes.length })}{v.drums ? ` · ${t('midi.drumsTag')}` : ''}</Text>
                  </View>
                  <View style={styles.roles} accessibilityRole="radiogroup">
                    {ROLES[instrument].map(([role, label]) => (
                      <Button key={role} label={t(label)} kind={roleOf(v.id) === role ? 'chipOn' : 'chip'} onPress={() => setRoles(r => ({ ...r, [v.id]: role }))} />
                    ))}
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.group}>
              <Text style={styles.label} nativeID="midi-title">{t('compose.title')}</Text>
              <TextInput value={title} onChangeText={setTitle} placeholder={t('compose.titleHint')} placeholderTextColor={colors.mute}
                maxLength={80} accessibilityLabelledBy="midi-title" style={styles.input} returnKeyType="done" />
            </View>
            {draft?.bars === MAX_BARS && <Text style={styles.hint}>{t('midi.long')}</Text>}
          </>
        )}
        {message && <Text style={styles.error} accessibilityRole="alert">{message}</Text>}
      </ScrollView>
      {song && (
        <Button label={t(busy ? 'compose.creating' : 'midi.go')} disabled={busy || !draft?.notes.length} onPress={() => void create()}
          icon={busy ? <ActivityIndicator color={colors.bg} /> : undefined} />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 12 },
  h1: { color: colors.strong, fontSize: 30, fontWeight: '700' },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 21 },
  group: { gap: 10 },
  label: { color: colors.mute, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  track: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderRadius: 14, padding: 10 },
  trackName: { color: colors.strong, fontSize: 15, fontWeight: '600' },
  trackSub: { color: colors.mute, fontSize: 12 },
  roles: { flexDirection: 'row', gap: 4 },
  hint: { color: colors.mute, fontSize: 13, lineHeight: 19 },
  input: { height: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, color: colors.strong,
    paddingHorizontal: 14, fontSize: 17 },
  error: { color: '#FCA5A5', fontSize: 14 },
})
