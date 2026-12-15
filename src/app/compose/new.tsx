import { router } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ApiError } from '../../lib/api'
import { MAX_BPM, MIN_BPM, starterBeat, tapTempo, TIME_SIGNATURES, type Draft } from '../../lib/compose'
import { createComposition } from '../../lib/compositions'
import { INSTRUMENT_KEYS, INSTRUMENTS, type InstrumentKey } from '../../instruments'
import type { Key } from '../../lib/i18n'
import { useT } from '../../lib/usePrefs'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { colors } from '../../ui/theme'

const SUB: Record<InstrumentKey, Key> = {
  batterie: 'compose.pieces', piano: 'compose.range.piano', guitare: 'compose.range.guitare', violon: 'compose.range.violon',
}
const BARS = 4

export default function NewSong() {
  const { t } = useT()
  const [title, setTitle] = useState('')
  const [bpm, setBpm] = useState(100)
  const [beats, setBeats] = useState(4)
  const [spb, setSpb] = useState<3 | 4>(4)
  const [instrument, setInstrument] = useState<InstrumentKey>('batterie')
  const [starter, setStarter] = useState(true)
  const [taps, setTaps] = useState<number[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const nudge = (d: number) => setBpm(b => Math.min(MAX_BPM, Math.max(MIN_BPM, b + d)))
  const tap = () => {
    const now = Date.now()
    const next = [...taps.filter(t => now - t < 3000), now]
    setTaps(next)
    const t = tapTempo(next)
    if (t) setBpm(t)
  }

  const create = async () => {
    setBusy(true)
    setMessage(null)
    const shape = { beats_per_bar: beats, steps_per_beat: spb, bars: BARS }
    const drums = instrument === 'batterie'
    const draft: Draft = { instrument, title: title.trim() || t('compose.untitled'), bpm, ...shape, notes: drums && starter ? starterBeat(shape) : [] }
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
      <ScrollView contentContainerStyle={{ gap: 26, paddingBottom: 16 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 6 }}>
          <Text style={styles.h1} accessibilityRole="header">{t('compose.newTitle')}</Text>
          <Text style={styles.sub}>{t('compose.newIntro')}</Text>
        </View>

        <View style={styles.group}>
          <Text style={styles.label}>{t('compose.instrument')}</Text>
          <View style={styles.grid} accessibilityRole="radiogroup">
            {INSTRUMENT_KEYS.map(key => {
              const on = instrument === key
              return (
                <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={t(INSTRUMENTS[key].label)}
                  onPress={() => setInstrument(key)} style={({ pressed }) => [styles.instrument, on ? styles.instrumentOn : styles.instrumentOff, pressed && { opacity: 0.8 }]}>
                  <Text style={[styles.instrumentName, on && { color: colors.bg }]}>{t(INSTRUMENTS[key].label)}</Text>
                  <Text style={[styles.instrumentSub, on && { color: colors.bg }]}>{t(SUB[key])}</Text>
                </Pressable>
              )
            })}
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.label} nativeID="title-label">{t('compose.title')}</Text>
          <TextInput value={title} onChangeText={setTitle} placeholder={t('compose.titleHint')} placeholderTextColor={colors.mute}
            maxLength={80} accessibilityLabelledBy="title-label" style={styles.input} returnKeyType="done" />
        </View>

        <View style={styles.group}>
          <View style={styles.between}>
            <Text style={styles.label}>{t('compose.tempo')}</Text>
            <Text style={styles.bpm} accessibilityLiveRegion="polite">{bpm} BPM</Text>
          </View>
          <View style={styles.row}>
            <Button label="−" kind="chip" accessibilityLabel={t('play.slower')} style={styles.round} onPress={() => nudge(-5)} />
            <Button label="+" kind="chip" accessibilityLabel={t('play.faster')} style={styles.round} onPress={() => nudge(5)} />
            <Button label={t('compose.tap')} kind="chip" style={{ flex: 1 }} accessibilityLabel={t('compose.tapLabel')} onPress={tap} />
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.label}>{t('compose.time')}</Text>
          <View style={styles.wrap}>
            {TIME_SIGNATURES.map(n => <Button key={n} label={`${n}/4`} kind={beats === n ? 'chipOn' : 'chip'} onPress={() => setBeats(n)} />)}
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.label}>{t('compose.grid')}</Text>
          <View style={styles.row}>
            <Button label={t('compose.sixteenths')} kind={spb === 4 ? 'chipOn' : 'chip'} style={{ flex: 1 }} onPress={() => setSpb(4)} />
            <Button label={t('compose.triplets')} kind={spb === 3 ? 'chipOn' : 'chip'} style={{ flex: 1 }} onPress={() => setSpb(3)} />
          </View>
        </View>

        {instrument === 'batterie' && <View style={styles.group}>
          <Text style={styles.label}>{t('compose.startFrom')}</Text>
          <View style={styles.row}>
            <Button label={t('compose.basicBeat')} kind={starter ? 'chipOn' : 'chip'} style={{ flex: 1 }} onPress={() => setStarter(true)} />
            <Button label={t('compose.empty')} kind={!starter ? 'chipOn' : 'chip'} style={{ flex: 1 }} onPress={() => setStarter(false)} />
          </View>
        </View>}
        {message && <Text style={styles.error} accessibilityRole="alert">{message}</Text>}
      </ScrollView>
      <Button label={t(busy ? 'compose.creating' : 'compose.create')} disabled={busy} onPress={() => void create()}
        icon={busy ? <ActivityIndicator color={colors.bg} /> : undefined} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 12 },
  h1: { color: colors.strong, fontSize: 30, fontWeight: '700' },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 21 },
  group: { gap: 10 },
  label: { color: colors.mute, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  bpm: { color: colors.strong, fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] },
  round: { width: 44, paddingHorizontal: 0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  instrument: { flexBasis: '47%', flexGrow: 1, minHeight: 76, borderRadius: 16, padding: 12, justifyContent: 'flex-end', gap: 2 },
  instrumentOn: { backgroundColor: colors.accent },
  instrumentOff: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  instrumentName: { color: colors.text, fontSize: 16, fontWeight: '700' },
  instrumentSub: { color: colors.mute, fontSize: 12 },
  input: { height: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, color: colors.strong,
    paddingHorizontal: 14, fontSize: 17 },
  error: { color: '#FCA5A5', fontSize: 14 },
})
