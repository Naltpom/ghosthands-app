import { router } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { INSTRUMENT_KEYS, INSTRUMENTS, isInstrument, type InstrumentKey } from '../instruments'
import { fetchCatalog, type SheetSummary } from '../lib/catalog'
import type { Key } from '../lib/i18n'
import { chosenInstruments } from '../lib/prefs'
import { savePrefs, usePrefs, useT } from '../lib/usePrefs'
import { DifficultyBars } from '../listen/Difficulty'
import { firstSongs } from '../onboarding/picks'
import { ONBOARDING_VERSION } from '../onboarding/version'
import { useSession } from '../lib/session'
import { markOnboarding } from '../social/api'
import { track } from '../telemetry'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { SongThumb } from '../ui/SongThumb'
import { colors, fonts } from '../ui/theme'

const LEVELS = [1, 3, 4] as const

/** Accueil guidé : un ou plusieurs instruments, niveau, puis trois morceaux pour commencer. Passer à tout moment le
 * ferme et compte comme vu. */
export default function Onboarding() {
  const { t } = useT()
  const prefs = usePrefs()
  const { user } = useSession()
  const [step, setStep] = useState(0)
  const [picked, setPicked] = useState<InstrumentKey[]>(() => {
    const known = chosenInstruments(prefs).filter(isInstrument)
    return known.length ? known : ['batterie']
  })
  const [level, setLevel] = useState<number>(prefs.level ?? 1)
  const [sheets, setSheets] = useState<SheetSummary[] | null>(null)
  useEffect(() => { fetchCatalog().then(setSheets, () => setSheets([])) }, [])
  const picks = useMemo(() => firstSongs(sheets ?? [], picked, level), [sheets, picked, level])
  const toggle = (k: InstrumentKey) => setPicked(p => {
    if (!p.includes(k)) return [...p, k]
    return p.length > 1 ? p.filter(x => x !== k) : p
  })

  const finish = (then?: () => void) => {
    savePrefs({ instrument: picked[0], instruments: picked, level, onboardingVersion: ONBOARDING_VERSION })
    if (user) void markOnboarding(ONBOARDING_VERSION).catch(() => {})
    track('onboarding_done')
    router.back()
    then?.()
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <Text style={styles.step}>{t('onboarding.step', { n: step + 1 })}</Text>
        <Pressable accessibilityRole="button" onPress={() => finish()} hitSlop={10}><Text style={styles.skip}>{t('onboarding.skip')}</Text></Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {step === 0 && (
          <>
            <Text style={styles.h1} accessibilityRole="header">{t('onboarding.instrumentTitle')}</Text>
            <Text style={styles.sub}>{t('onboarding.instrumentSub')}</Text>
            <View style={styles.grid}>
              {INSTRUMENT_KEYS.map(k => {
                const on = picked.includes(k)
                return (
                  <Pressable key={k} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => toggle(k)}
                    style={({ pressed }) => [styles.tile, on && styles.on, pressed && { opacity: 0.85 }]}>
                    <View style={[styles.box, on && styles.boxOn]}>{on && <Icon name="check" size={14} color={colors.bg} />}</View>
                    <Icon name={k} size={34} color={on ? colors.accent : colors.text} />
                    <Text style={styles.tileText}>{t(INSTRUMENTS[k].label)}</Text>
                  </Pressable>
                )
              })}
            </View>
          </>
        )}
        {step === 1 && (
          <>
            <Text style={styles.h1} accessibilityRole="header">{t('onboarding.levelTitle')}</Text>
            <Text style={styles.sub}>{t('onboarding.levelSub')}</Text>
            <View style={{ gap: 10 }} accessibilityRole="radiogroup">
              {LEVELS.map(l => (
                <Pressable key={l} accessibilityRole="radio" accessibilityState={{ checked: l === level }} onPress={() => setLevel(l)}
                  style={({ pressed }) => [styles.row, l === level && styles.on, pressed && { opacity: 0.85 }]}>
                  <DifficultyBars level={l} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.tileText}>{t(`onboarding.level.${l}` as Key)}</Text>
                    <Text style={styles.hint}>{t(`onboarding.level.${l}Hint` as Key)}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </>
        )}
        {step === 2 && (
          <>
            <Text style={styles.h1} accessibilityRole="header">{t('onboarding.songsTitle')}</Text>
            <Text style={styles.sub}>{t('onboarding.songsSub')}</Text>
            {sheets && !picks.length && <Text style={styles.hint}>{t('onboarding.noSongs')}</Text>}
            <View style={{ gap: 10 }}>
              {picks.map(s => (
                <Pressable key={s.id} accessibilityRole="button" onPress={() => finish(() => router.push(`/song/${s.id}`))}
                  style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}>
                  <SongThumb id={s.id} width={48} height={64} radius={10} noteHeight={4} />
                  <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                    <Text style={styles.tileText} numberOfLines={1}>{s.title}</Text>
                    {!!s.composer && <Text style={styles.hint} numberOfLines={1}>{s.composer}</Text>}
                    <DifficultyBars level={s.level} label />
                  </View>
                  <Icon name="play" size={18} color={colors.accent} />
                </Pressable>
              ))}
            </View>
          </>
        )}
      </ScrollView>
      <Button label={t(step < 2 ? 'onboarding.next' : 'onboarding.done')} onPress={() => (step < 2 ? setStep(step + 1) : finish())} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 16 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  step: { color: colors.mute, fontSize: 13, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  skip: { color: colors.mute, fontSize: 15, fontWeight: '600' },
  body: { gap: 14, paddingVertical: 12 },
  h1: { color: colors.strong, fontSize: 30, lineHeight: 34, fontFamily: fonts.title, letterSpacing: -0.5 },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 22, marginBottom: 8 },
  hint: { color: colors.mute, fontSize: 13, lineHeight: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { flexBasis: '47%', flexGrow: 1, aspectRatio: 1.1, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', gap: 10 },
  on: { borderColor: colors.accent, backgroundColor: colors.raised },
  box: { position: 'absolute', top: 12, right: 12, width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  boxOn: { borderColor: colors.accent, backgroundColor: colors.accent },
  tileText: { color: colors.text, fontSize: 16, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
})
