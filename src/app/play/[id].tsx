import { router, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { fetchNotes } from '../../lib/catalog'
import { DrumPlayer } from '../../lib/drums'
import { baseBpm, beatTimes, buildHits, clampBpm, formatTime, limbsFor, MODES, sectionsOf, type Mode, type SheetNotes } from '../../lib/practice'
import { useSession } from '../../lib/session'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { Highway, type Clock } from '../../ui/Highway'
import { colors } from '../../ui/theme'

export default function Play() {
  const { id, section } = useLocalSearchParams<{ id: string; section?: string }>()
  const { entitlement } = useSession()
  const { width, height } = useWindowDimensions()
  const [data, setData] = useState<SheetNotes | null>(null)
  const [error, setError] = useState(false)
  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState<Mode>('all')
  const [bpm, setBpm] = useState(120)
  const [muteMine, setMuteMine] = useState(false)
  const [metronome, setMetronome] = useState(true)
  const [sectionIdx, setSectionIdx] = useState<number | null>(section !== undefined ? Number(section) : null)
  const [playing, setPlaying] = useState(false)
  const [clock, setClock] = useState<Clock>({ wallMs: Date.now(), song: 0, rate: 0 })
  const player = useRef<DrumPlayer | null>(null)

  useEffect(() => {
    fetchNotes(Number(id), entitlement.pro).then(d => { setData(d); setBpm(Math.round(baseBpm(d))) }, () => setError(true))
  }, [id, entitlement.pro])

  const hits = useMemo(() => (data ? buildHits(data.notes) : []), [data])
  const sections = useMemo(() => (data ? sectionsOf(data) : []), [data])
  const base = data ? baseBpm(data) : 120
  const range = sectionIdx !== null && sections[sectionIdx] ? sections[sectionIdx] : { start: 0, end: data?.duration ?? 0 }
  const active = limbsFor(mode)

  useEffect(() => {
    if (!data) return
    const p = new DrumPlayer(hits, beatTimes(data))
    player.current = p
    setReady(false)
    p.load().then(() => setReady(true), () => setError(true))
    return () => { p.release(); player.current = null }
  }, [data, hits])

  const start = useCallback(async (from: number, nextBpm = bpm) => {
    const p = player.current
    if (!p) return
    await p.play({ from, loopStart: range.start, to: range.end, rate: nextBpm / base, muted: muteMine ? active : [],
      metronome, loop: sectionIdx !== null })
    setPlaying(true)
    setClock(p.clock())
  }, [bpm, base, range.start, range.end, muteMine, active, metronome, sectionIdx])

  const stop = useCallback(() => {
    const p = player.current
    if (!p) return
    p.stop()
    setPlaying(false)
    setClock(p.clock())
  }, [])

  useEffect(() => {
    if (!playing) return
    const p = player.current
    const watch = setInterval(() => {
      if (p && !p.playing) { setPlaying(false); setClock(p.clock()) }
    }, 250)
    return () => clearInterval(watch)
  }, [playing])

  const restartIfPlaying = (nextBpm?: number) => {
    const p = player.current
    if (p && playing) void start(p.songTime(), nextBpm)
  }

  const changeBpm = (value: number) => {
    const next = clampBpm(value, base)
    setBpm(next)
    restartIfPlaying(next)
  }

  useEffect(() => { restartIfPlaying() }, [mode, muteMine, metronome])

  const pickSection = (i: number | null) => {
    stop()
    setSectionIdx(i)
    const from = i === null ? 0 : sections[i].start
    player.current?.seek(from)
    setClock({ wallMs: Date.now(), song: from, rate: 0 })
  }

  const resumeAt = (t: number) => (t < range.start || t >= range.end - 0.05 ? range.start : t)

  const rewind = () => {
    const p = player.current
    if (!p) return
    const to = Math.max(range.start, p.songTime() - 5)
    if (playing) void start(to)
    else { p.seek(to); setClock({ wallMs: Date.now(), song: to, rate: 0 }) }
  }

  if (error) return <SafeAreaView style={styles.screen}><BackButton /><Text style={styles.sub}>This song could not be loaded.</Text></SafeAreaView>
  if (!data) return <SafeAreaView style={styles.screen}><BackButton /><ActivityIndicator color={colors.accent} /></SafeAreaView>

  const highwayW = width - 32
  const highwayH = Math.max(340, Math.min(height * 0.56, 540))
  const pct = Math.round((bpm / base) * 100)

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <BackButton />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.title} numberOfLines={1}>{data.title}</Text>
          <Text style={styles.sub} numberOfLines={1}>
            {sectionIdx === null ? 'Whole song' : `${sections[sectionIdx].name} · loop ${formatTime(range.start)}–${formatTime(range.end)}`}
          </Text>
        </View>
      </View>
      <Highway hits={hits} clock={clock} active={active} viewRate={bpm / base} width={highwayW} height={highwayH} />
      {!data.full && (
        <Text style={styles.preview} onPress={() => router.push('/pro')}>Preview: first {Math.round(data.duration)} s · Go Pro for the whole song</Text>
      )}
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 8 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rowGap}>
          <Button label="Whole song" kind={sectionIdx === null ? 'chipOn' : 'chip'} onPress={() => pickSection(null)} />
          {sections.length > 1 && sections.map((s, i) => (
            <Button key={`${s.start}-${i}`} label={s.name} kind={sectionIdx === i ? 'chipOn' : 'chip'} onPress={() => pickSection(i)} />
          ))}
        </ScrollView>
        <View accessibilityLabel="What you play" style={styles.wrap}>
          {MODES.map(m => <Button key={m.id} label={m.label} kind={mode === m.id ? 'chipOn' : 'chip'} onPress={() => setMode(m.id)} />)}
        </View>
        <View style={{ gap: 8 }}>
          <View style={styles.tempoRow}>
            <Text style={styles.sub}>Tempo</Text>
            <Text style={styles.bpm}>{bpm} BPM <Text style={styles.sub}>{pct}%</Text></Text>
          </View>
          <View style={styles.rowGap}>
            <Button label="−5" kind="chip" accessibilityLabel="Slower" onPress={() => changeBpm(bpm - 5)} />
            {[50, 75, 100].map(p => (
              <Button key={p} label={`${p}%`} kind={pct === p ? 'chipOn' : 'chip'} onPress={() => changeBpm((base * p) / 100)} />
            ))}
            <Button label="+5" kind="chip" accessibilityLabel="Faster" onPress={() => changeBpm(bpm + 5)} />
          </View>
        </View>
        <View style={styles.rowGap}>
          <Button label={muteMine ? 'My part muted' : 'Mute my part'} kind={muteMine ? 'chipOn' : 'chip'} onPress={() => setMuteMine(v => !v)} />
          <Button label="Metronome" kind={metronome ? 'chipOn' : 'chip'} onPress={() => setMetronome(v => !v)} />
        </View>
      </ScrollView>
      <View style={styles.controls}>
        <Button label="«" kind="ghost" accessibilityLabel="Back 5 seconds" style={styles.square} onPress={rewind} />
        <Button label={!ready ? 'Loading…' : playing ? 'Pause' : 'Play'} disabled={!ready} style={{ flex: 1 }}
          onPress={() => (playing ? stop() : void start(resumeAt(player.current?.songTime() ?? range.start)))} />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingBottom: 12, gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { color: colors.strong, fontSize: 16, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 13 },
  preview: { color: colors.accent, fontSize: 13, textAlign: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  rowGap: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  tempoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  bpm: { color: colors.strong, fontSize: 20, fontWeight: '700' },
  controls: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  square: { width: 56, paddingHorizontal: 0 },
})
