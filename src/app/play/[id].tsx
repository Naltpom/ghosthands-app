import { router, useFocusEffect, useLocalSearchParams } from 'expo-router'
import * as ScreenOrientation from 'expo-screen-orientation'
import { countInFor } from '../../lib/countin'
import { lockDefault } from '../../lib/orientation'
import { StatusBar } from 'expo-status-bar'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, AppState, BackHandler, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler'
import { useSharedValue } from 'react-native-reanimated'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { scheduleOnRN } from 'react-native-worklets'
import { loadTracks, type SongSource } from '../../lib/songSource'
import { INSTRUMENTS, isInstrument, isPitched, partsFor, PITCHED } from '../../instruments'
import type { PartMode } from '../../instruments/common/notes'
import { laneAlpha } from '../../instruments/common/stage'
import { changeSound, createPlayer, trackPlayer } from '../../instruments/players'
import { SOUNDS, soundOf } from '../../sounds/registry'
import { PitchedStage } from '../../instruments/Stage'
import { baseBpm, beatsPerBar, beatTimes, bpmAt, clampPct, formatTime, PCT_STEP, LIMBS, limbsFor, MODES, scrollTime, sectionsOf, type Limb, type Mode, type SheetNotes } from '../../lib/practice'
import { scoreOf } from '../../game/events'
import { canPlayAll } from '../../lib/access'
import { useSession } from '../../lib/session'
import type { Key } from '../../lib/i18n'
import { chosenInstruments, panelStyleOf, RIDE, styleOf } from '../../lib/prefs'
import { loadPrefs, usePrefs, useT } from '../../lib/usePrefs'
import { coverUri } from '../../lib/catalog'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { Highway, type Clock } from '../../ui/Highway'
import { Icon } from '../../ui/Icon'
import { Scrubber } from '../../ui/Scrubber'
import { SongBackdrop } from '../../ui/SongBackdrop'
import { SwitchRow } from '../../ui/SwitchRow'
import { ViewPicker } from '../../ui/ViewPicker'
import { TempoBar } from '../../ui/TempoBar'
import { PEEK_H, Sheet } from '../../ui/Sheet'
import { colors } from '../../ui/theme'
import { track } from '../../telemetry'
import { playSong } from '../../telemetry/queue'
import { localDay } from '../../progress/meter'
import { recordMiss } from '../../progress/misses'
import { barAt } from '../../progress/passages'
import { useMeter } from '../../progress/useMeter'
import { useWaitMode } from '../../hear/useWaitMode'
import { LoopBar } from '../../practice/LoopBar'
import { nextTempo, setPoint, type AB, type Span } from '../../practice/loop'
import { gameSong } from '../../game/api'
import { DecorPicker } from '../../game/slide/DecorPicker'
import { randomDecor, rideDecor, type Decor } from '../../game/slide/decors'
import { PlayItSheet } from '../../game/Promote'
import { FREE_TAKE_SECONDS, useTake } from '../../practice/useTake'
import { noteName, targetsOf } from '../../hear/wait'
import { Ensemble } from '../../orchestra/ensemble'
import { RideStage } from '../../ride/RideStage'
import { useRideArt } from '../../ride/useRideArt'
import { TrackPills } from '../../orchestra/TrackPills'

export default function Play() {
  const { id, section, source } = useLocalSearchParams<{ id: string; section?: string; source?: SongSource }>()
  const { entitlement, user } = useSession()
  const playAll = canPlayAll(entitlement)
  const { t } = useT()
  const prefs = usePrefs()
  const insets = useSafeAreaInsets()
  const [sheets, setSheets] = useState<SheetNotes[] | null>(null)
  const [trackIdx, setTrackIdx] = useState(0)
  const [backing, setBacking] = useState(true)
  const [orchestra, setOrchestra] = useState(false)
  const data = sheets?.[trackIdx] ?? null
  const [drawnDecor] = useState(randomDecor)
  const [pickedDecor, setPickedDecor] = useState<Decor | null>(null)
  const decor = pickedDecor ?? rideDecor(data?.decor) ?? drawnDecor
  const [error, setError] = useState(false)
  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState<string>('all')
  const [pct, setPct] = useState(100)
  const [draftPct, setDraftPct] = useState<number | null>(null)
  const [muteMine, setMuteMine] = useState(false)
  const [waitOn, setWaitOn] = useState(false)
  const [metronome, setMetronome] = useState(true)
  const [sound, setSound] = useState<string | null>(null)
  const [sectionIdx, setSectionIdx] = useState<number | null>(section !== undefined && playAll ? Number(section) : null)
  const [ab, setAb] = useState<AB | null>(null)
  const [autoTempo, setAutoTempo] = useState(false)
  const stops = useRef(0)
  const take = useTake(`${source ?? 'sheet'}-${id}`, playAll, playAll ? null : FREE_TAKE_SECONDS)
  const [playing, setPlaying] = useState(false)
  const [endOpen, setEndOpen] = useState(false)
  const endShown = useRef(false)
  const [stage, setStage] = useState({ w: 0, h: 0 })
  const [clock, setClock] = useState<Clock>({ wallMs: Date.now(), song: 0, rate: 0 })
  const player = useRef<Ensemble | null>(null)
  const meter = useMeter(data?.duration ?? 0, source ? undefined : Number(id), () => player.current?.songTime() ?? 0, playSong(id, source))
  const playingRef = useRef(false)
  playingRef.current = playing
  const scrolling = useRef<{ resume: boolean } | null>(null)
  const hold = useSharedValue(-1)
  const origin = useSharedValue(-1)
  const scrollView = useSharedValue([0, 0, 1, 1])
  const window = useWindowDimensions()
  const landscape = window.width > window.height
  const [full, setFull] = useState(false)
  const [chrome, setChrome] = useState(true)
  const focused = useRef(false)
  const fullRef = useRef(full)
  fullRef.current = full

  useEffect(() => {
    const label = (a: number, b: number) => t('compose.barsRange', { a, b })
    const load = loadTracks(id, source, playAll, label)
    Promise.all([load, loadPrefs()]).then(([all, prefs]) => {
      const mine = chosenInstruments(prefs)
      const first = Math.max(0, all.findIndex(s => mine.includes(s.instrument)))
      setSheets(all)
      setTrackIdx(first)
      track('play_start', { song: playSong(id, source), detail: all[first].instrument })
      setSound(all[first].sound ?? null)
      setPct(clampPct(prefs.tempo))
      setMetronome(prefs.metronome)
    }, () => setError(true))
  }, [id, source, playAll])

  const parts = useMemo(() => {
    const beats = sheets?.length ? beatTimes(sheets[0]) : []
    return (sheets ?? []).map(s => {
      const score = scoreOf(s)
      const all = score.pitched ? partsFor(PITCHED[score.pitched], score.notes).modes[0].parts : LIMBS
      return { sheet: s, ...score, beats, all }
    })
  }, [sheets])

  const key = data && isInstrument(data.instrument) ? data.instrument : 'batterie'
  const rideArt = useRideArt(key, data && styleOf(prefs, key) === RIDE ? decor : null)
  const pitched = isPitched(key) ? key : null
  const notes = parts[trackIdx]?.notes ?? []
  const hits = parts[trackIdx]?.hits ?? []
  const modes: PartMode[] = useMemo(
    () => (pitched ? partsFor(PITCHED[pitched], notes).modes : MODES.map(m => ({ ...m, parts: limbsFor(m.id as Mode) }))), [pitched, notes])
  const sections = useMemo(() => (data ? sectionsOf(data) : []), [data])
  const beats = parts[trackIdx]?.beats ?? []
  const barLength = beatsPerBar(data?.time_signature)
  const base = data ? baseBpm(data) : 120
  const duration = data?.duration ?? 0
  const spanOf = useCallback((loop: AB | null, idx: number | null): Span => loop?.b != null ? { start: loop.a, end: loop.b, loop: true }
    : idx !== null && sections[idx] ? { start: sections[idx].start, end: sections[idx].end, loop: true }
    : { start: 0, end: duration, loop: false }, [sections, duration])
  const range = useMemo(() => spanOf(ab, sectionIdx), [spanOf, ab, sectionIdx])
  const looping = range.loop
  const canLoop = playAll || !!data?.free_today
  const gameable = !!data?.full && (!source || source === 'community')
  const active = useMemo(() => modes.find(m => m.id === mode)?.parts ?? modes[0].parts, [modes, mode])
  const targets = useMemo(() => targetsOf(pitched
    ? notes.filter(n => !n.backing && (active as string[]).includes(n.part)).map(n => ({ t: n.t, pitch: n.pitch }))
    : hits.filter(h => (active as string[]).includes(h.limb)).map(h => ({ t: h.t, pitch: null }))), [pitched, notes, hits, active])
  const wait = useWaitMode({ enabled: waitOn, targets, playing, songTime: () => player.current?.songTime() ?? 0,
    pause: () => {
      stops.current += 1
      const at = player.current?.songTime() ?? 0
      if (!source && data) recordMiss({ song: Number(id), title: data.title, bar: barAt(beats, beatsPerBar(data.time_signature), at), day: localDay() })
      stop()
    }, resume: t => void start(t) })
  const waitSeek = wait.seek


  useEffect(() => {
    if (!parts.length) return
    const players = parts.length === 1
      ? [createPlayer(parts[0].pitched, parts[0].sheet, parts[0].notes, parts[0].hits, parts[0].beats, parts[0].sheet.sound)]
      : parts.map(x => trackPlayer(x.pitched, x.notes, x.hits, x.beats, x.sheet.sound))
    const p = new Ensemble(players, trackIdx)
    player.current = p
    setReady(false)
    p.load().then(() => setReady(true), () => setError(true))
    return () => { p.release(); player.current = null }
  }, [parts])

  const pickSound = (next: string) => {
    setSound(next)
    if (player.current) void changeSound(player.current.leader, pitched, next)
  }

  const resume = useRef<number | null>(null)
  const pickTrack = (i: number) => {
    const p = player.current
    if (!p || i === trackIdx) return
    const at = p.songTime()
    if (playingRef.current) { stop(); resume.current = at }
    p.lead = i
    p.seek(at)
    setTrackIdx(i)
    setMode('all')
    setSound(parts[i].sheet.sound ?? null)
  }
  const toggleBacking = () => {
    if (player.current) player.current.backing = !backing
    setBacking(!backing)
  }

  /** Reprise de la boucle, au tempo et sur le passage du dernier départ. */
  const loopEnd = useRef((_pct: number, _span: Span) => {})
  /** `span` remplace la boucle en cours quand elle vient de changer dans ce même rendu ; `record` à faux pour réécouter
   * sa prise ou reprendre la boucle sans en enregistrer une nouvelle. */
  const start = useCallback(async (from: number, nextPct = pct, lead = false, span: Span = range, record = true) => {
    const p = player.current
    if (!p) return
    waitSeek(from)
    await p.play({ from, loopStart: span.start, to: span.end, rate: nextPct / 100, muted: muteMine || waitOn ? active : [],
      metronome, loop: span.loop, onLoop: () => loopEnd.current(nextPct, span), countIn: lead ? countInFor(beats, from, data?.time_signature) : undefined })
    meter.start(from, nextPct / 100, span.loop)
    setPlaying(true)
    setClock(p.clock())
    if (record) void take.onPlay(from, nextPct / 100)
  }, [pct, range, muteMine, waitOn, active, metronome, meter, waitSeek, beats, data?.time_signature, take])

  loopEnd.current = (at, span) => {
    const next = autoTempo && canLoop ? nextTempo(at, stops.current) : at
    stops.current = 0
    if (next !== at) setPct(next)
    void start(span.start, next, false, span, false)
  }

  const stop = useCallback(() => {
    const p = player.current
    if (!p) return
    meter.stop(p.songTime())
    p.stop()
    setPlaying(false)
    setClock(p.clock())
    take.stopListening()
    void take.onStop()
  }, [meter, take])

  useEffect(() => {
    if (!playing) return
    const p = player.current
    const watch = setInterval(() => {
      if (p && !p.playing) {
        meter.stop(p.songTime())
        setPlaying(false)
        setClock(p.clock())
        if (!endShown.current && !looping && !fullRef.current && p.songTime() >= range.end - 0.5) {
          endShown.current = true
          setEndOpen(true)
        }
      }
    }, 250)
    return () => clearInterval(watch)
  }, [playing, meter, looping, range.end])

  const setLoop = (next: AB | null) => {
    const at = player.current?.songTime() ?? 0
    const idx = next?.b != null ? null : sectionIdx
    setSectionIdx(idx)
    setAb(next)
    if (!ready) return
    if (next?.b != null) void start(next.a, pct, false, spanOf(next, null))
    else if (!next && playing) void start(at, pct, false, spanOf(null, idx))
  }
  const markPoint = (point: 'a' | 'b') => {
    if (!canLoop) { router.push('/pro?why=practice'); return }
    const next = setPoint(ab, point, player.current?.songTime() ?? 0)
    if (next !== ab) setLoop(next)
  }

  const listenTake = async () => {
    stop()
    take.setArmed(false)
    await take.onStop()
    const tk = take.listen()
    if (tk) void start(tk.from, Math.round(tk.rate * 100), false, range, false)
  }

  const restartIfPlaying = (nextPct?: number) => {
    const p = player.current
    if (p && playing) void start(p.songTime(), nextPct)
  }

  const changePct = (value: number) => {
    const next = clampPct(value)
    setDraftPct(null)
    setPct(next)
    restartIfPlaying(next)
  }

  useEffect(() => { restartIfPlaying() }, [mode, muteMine, waitOn, metronome, backing])
  useEffect(() => {
    const at = resume.current
    resume.current = null
    if (at !== null) void start(at)
  }, [trackIdx])

  const pickSection = (i: number | null) => {
    if (i !== null && !canLoop) { router.push('/pro?why=practice'); return }
    stop()
    setAb(null)
    setSectionIdx(i)
    const from = i === null ? 0 : sections[i].start
    player.current?.seek(from)
    setClock({ wallMs: Date.now(), song: from, rate: 0 })
  }

  useEffect(() => {
    const sub = AppState.addEventListener('change', s => { if (s !== 'active' && playingRef.current) stop() })
    return () => sub.remove()
  }, [stop])

  useEffect(() => {
    scrollView.value = [range.start, Math.max(range.start, range.end - 0.25), stage.h, pct / 100]
  }, [range.start, range.end, stage.h, pct, scrollView])
  useEffect(() => { if (!scrolling.current) hold.value = -1 }, [clock, hold])

  const scrollActions = useRef({ begin: () => {}, end: (_t: number) => {} })
  scrollActions.current = {
    begin: () => {
      const p = player.current
      if (!p) return
      const at = p.songTime()
      scrolling.current = { resume: playingRef.current }
      hold.value = at
      origin.value = at
      if (playingRef.current) stop()
    },
    end: (at: number) => {
      const s = scrolling.current
      scrolling.current = null
      origin.value = -1
      if (!s) return
      if (s.resume) void start(at)
      else { player.current?.seek(at); setClock({ wallMs: Date.now(), song: at, rate: 0 }) }
    },
  }
  const beginScroll = useCallback(() => scrollActions.current.begin(), [])
  const endScroll = useCallback((at: number) => scrollActions.current.end(at), [])

  const scroll = usePanGesture({
    activeOffsetY: [-12, 12],
    failOffsetX: [-30, 30],
    onActivate: () => {
      'worklet'
      scheduleOnRN(beginScroll)
    },
    onUpdate: ev => {
      'worklet'
      if (origin.value < 0) return
      const [lo, hi, h, rate] = scrollView.value
      hold.value = scrollTime(origin.value, ev.translationY, h, rate, lo, hi)
    },
    onDeactivate: () => {
      'worklet'
      scheduleOnRN(endScroll, hold.value)
    },
  })

  const toggleChrome = useCallback(() => { if (fullRef.current) setChrome(c => !c) }, [])
  const tap = useTapGesture({
    onActivate: () => {
      'worklet'
      scheduleOnRN(toggleChrome)
    },
  })
  const stageGesture = useCompetingGestures(scroll, tap)

  useFocusEffect(useCallback(() => {
    focused.current = true
    void orient(fullRef.current)
    return () => {
      focused.current = false
      void lockDefault()
    }
  }, []))
  useEffect(() => { if (focused.current) void orient(full) }, [full])

  useEffect(() => {
    if (!full) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setFull(false); return true })
    return () => sub.remove()
  }, [full])

  useEffect(() => {
    if (!full || !chrome || !playing) return
    const hide = setTimeout(() => setChrome(false), 3000)
    return () => clearTimeout(hide)
  }, [full, chrome, playing])

  const toggleFull = () => {
    setChrome(true)
    setFull(f => !f)
  }

  const resumeAt = (t: number) => (t < range.start || t >= range.end - 0.05 ? range.start : t)

  const seekTo = (t: number) => {
    const p = player.current
    if (!p) return
    const to = Math.max(range.start, Math.min(t, range.end - 0.25))
    if (playing) void start(to)
    else { p.seek(to); setClock({ wallMs: Date.now(), song: to, rate: 0 }) }
  }

  if (error) return <SafeAreaView style={styles.screen}><BackButton /><Text style={styles.sub}>{t('common.songError')}</Text></SafeAreaView>
  if (!data) return <SafeAreaView style={styles.screen}><BackButton /><ActivityIndicator color={colors.accent} /></SafeAreaView>

  const shownPct = draftPct ?? pct
  const shownTracks = orchestra ? parts.map((_, i) => i) : [trackIdx]
  const trackPills = parts.length > 1 && (
    <TrackPills instruments={parts.map(x => x.sheet.instrument)} current={trackIdx} onPick={pickTrack} actions={[
      { icon: backing ? 'speaker' : 'speakerOff', label: t(backing ? 'orchestra.backingOn' : 'orchestra.backingOff'), onPress: toggleBacking },
      { icon: 'columns', label: t('orchestra.view'), on: orchestra, onPress: () => setOrchestra(o => !o) },
    ]} />
  )
  const current = modes.find(m => m.id === mode)
  const modeLabel = current ? t(current.label, current.params) : t('mode.all')
  const summary = [
    ab?.b != null ? t('loop.on', { a: formatTime(ab.a), b: formatTime(ab.b) }) : sectionIdx === null ? t('play.wholeSong') : t('play.loop', { name: sections[sectionIdx].name }),
    `${pct}%`,
    mode === 'all' ? null : modeLabel,
  ].filter(Boolean).join(' · ')
  const total = ab || sectionIdx === null ? data.full_duration ?? data.duration : range.end

  const lanes = laneAlpha(prefs.backdrop)
  const stageView = (
    <GestureDetector gesture={stageGesture}>
      <View style={{ flex: 1 }} onLayout={e => setStage({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {stage.w > 0 && (
          <View style={styles.columns}>
            {shownTracks.map(i => {
              const x = parts[i]
              const w = Math.floor(stage.w / shownTracks.length)
              const on = i === trackIdx ? active : x.all
              const instrument = x.pitched ?? 'batterie'
              return (
                <View key={i} style={i === trackIdx || !orchestra ? null : styles.dim}>
                  {i === trackIdx && styleOf(prefs, instrument) === RIDE
                    ? <RideStage instrument={instrument} art={rideArt} notes={x.notes} hits={x.hits} duration={x.sheet.duration} beats={x.beats}
                        beatsPerBar={barLength} clock={clock} hold={hold} active={on} viewRate={pct / 100} width={w} height={stage.h} />
                    : x.pitched
                    ? <PitchedStage instrument={x.pitched} data={x.sheet} notes={x.notes} beats={x.beats} beatsPerBar={barLength} clock={clock} hold={hold}
                        active={on} viewRate={pct / 100} width={w} height={stage.h} look={panelStyleOf(prefs, x.pitched)} alpha={lanes} />
                    : <Highway hits={x.hits} beats={x.beats} beatsPerBar={barLength} clock={clock} hold={hold} active={on as Limb[]}
                        viewRate={pct / 100} width={w} height={stage.h} look={panelStyleOf(prefs, 'batterie')} alpha={lanes} />}
                </View>
              )
            })}
          </View>
        )}
        {wait.status === 'on' && (
          <View style={styles.waitBox} pointerEvents="none" accessibilityLiveRegion="polite">
            {wait.waiting && <Text style={styles.waitText}>{wait.waiting.pitches.length ? t('wait.play', { notes: wait.waiting.pitches.map(noteName).join(' · ') }) : t('wait.hit')}</Text>}
            <Text style={styles.sub}>{[t('wait.score', { n: wait.right, total: wait.total }), wait.keyboards ? t('wait.midi') : null].filter(Boolean).join(' · ')}</Text>
          </View>
        )}
      </View>
    </GestureDetector>
  )
  const playButton = (
    <Pressable accessibilityRole="button" accessibilityLabel={t(playing ? 'play.pause' : 'play.play')} accessibilityState={{ disabled: !ready, busy: !ready }}
      disabled={!ready} onPress={() => (playing ? stop() : void start(resumeAt(player.current?.songTime() ?? range.start), pct, prefs.countIn))}
      style={({ pressed }) => [styles.play, pressed && styles.pressed]}>
      {!ready ? <ActivityIndicator color={colors.bg} /> : <Icon name={playing ? 'pause' : 'play'} size={28} color={colors.bg} />}
    </Pressable>
  )
  const scrubber = <Scrubber clock={clock} hold={hold} start={range.start} end={range.end} total={total} ab={ab} onSeek={seekTo} />
  const loopBar = <LoopBar ab={ab} onSet={markPoint} onClear={() => setLoop(null)} />
  const fullButton = (
    <Pressable accessibilityRole="button" accessibilityLabel={t(full ? 'play.exitFullScreen' : 'play.fullScreen')} onPress={toggleFull}
      hitSlop={8} style={({ pressed }) => [styles.round44, pressed && styles.pressed]}>
      <Icon name={full ? 'shrink' : 'expand'} size={20} color={colors.text} />
    </Pressable>
  )
  const heading = (
    <View style={styles.top}>
      <BackButton />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.title} numberOfLines={1} accessibilityRole="header">{data.title}</Text>
        <Text style={styles.sub} numberOfLines={1}>{data.composer ?? t(INSTRUMENTS[key].label)}</Text>
      </View>
      {!landscape && fullButton}
    </View>
  )
  const top = <>{heading}{trackPills}</>
  const preview = !data.full && (
    <Pressable accessibilityRole="button" onPress={() => router.push('/pro?why=song')} style={styles.preview}>
      <Text style={styles.previewText} numberOfLines={landscape ? 2 : 1}>{t('play.preview', { s: Math.round(data.duration) })}</Text>
      <Text style={styles.previewCta}>{t('play.goPro')}</Text>
    </Pressable>
  )

  const backdrop = prefs.backdrop !== 'off' && (
    <SongBackdrop seed={Number(id) || 0} background={data.background} image={data.image ?? (source ? null : coverUri(Number(id)))} />
  )

  if (full) {
    return (
      <View style={[styles.root, { paddingLeft: insets.left, paddingRight: insets.right }]}>
        {prefs.backdrop === 'notes' && backdrop}
        <StatusBar hidden />
        {stageView}
        {chrome && (
          <>
            <View style={[styles.fullTop, { top: insets.top + 8, left: insets.left + 12 }]}>{fullButton}</View>
            <View style={[styles.fullBar, { bottom: insets.bottom + 8, left: insets.left + 12, right: insets.right + 12 }]}>
              {playButton}
              {scrubber}
            </View>
          </>
        )}
      </View>
    )
  }

  return (
    <View style={styles.root}>
      {backdrop}
      <StatusBar hidden={landscape} />
      {landscape ? (
        <SafeAreaView edges={['left', 'right']} style={[styles.screen, styles.wide, { paddingBottom: PEEK_H + insets.bottom + 8 }]}>
          {stageView}
          <View style={styles.side}>
            {top}
            <View style={{ flex: 1 }} />
            {preview}
            {ab && loopBar}
            <View style={styles.bar}>
              {playButton}
              {fullButton}
            </View>
            {scrubber}
          </View>
        </SafeAreaView>
      ) : (
        <SafeAreaView edges={['top']} style={[styles.screen, { paddingBottom: PEEK_H + insets.bottom + 12 }]}>
          {top}
          {stageView}
          {preview}
          {ab && loopBar}
          <View style={styles.bar}>
            {playButton}
            {scrubber}
          </View>
        </SafeAreaView>
      )}
      <Sheet title={t('play.settings')} summary={summary} bodyStyle={landscape && styles.sheetWide}>
        <View style={[styles.group, landscape && styles.half]}>
          <Text style={styles.label}>{t('view.label')}</Text>
          <ViewPicker instrument={key} />
          {styleOf(prefs, key) === RIDE && <DecorPicker current={decor} onPick={setPickedDecor} />}
        </View>
        <View style={[styles.group, landscape && styles.half]}>
          <Text style={styles.label}>{t('play.section')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
            <Button label={t('play.wholeSong')} kind={sectionIdx === null && ab?.b == null ? 'chipOn' : 'chip'} onPress={() => pickSection(null)} />
            {sections.length > 1 && sections.map((s, i) => (
              <Button key={`${s.start}-${i}`} label={s.name} kind={sectionIdx === i && ab?.b == null ? 'chipOn' : 'chip'} onPress={() => pickSection(i)} />
            ))}
          </ScrollView>
        </View>
        <View style={[styles.group, landscape && styles.half]}>
          <Text style={styles.label}>{t('loop.title')}</Text>
          {loopBar}
        </View>
        {modes.length > 1 && (
          <View style={[styles.group, landscape && styles.half]}>
            <Text style={styles.label}>{t('play.youPlay')}</Text>
            <View style={styles.wrap}>
              {modes.map(m => <Button key={m.id} label={t(m.label, m.params)} kind={mode === m.id ? 'chipOn' : 'chip'} onPress={() => setMode(m.id)} />)}
            </View>
          </View>
        )}
        <View style={[styles.group, landscape && styles.half]}>
          <Text style={styles.label}>{t('sound.label')}</Text>
          <View style={styles.wrap}>
            {SOUNDS[key].map(s => (
              <Button key={s} label={t(`sound.${s}` as Key)} kind={soundOf(key, sound) === s ? 'chipOn' : 'chip'} onPress={() => pickSound(s)} />
            ))}
          </View>
        </View>
        <View style={[styles.group, landscape && styles.half]}>
          <View style={styles.between}>
            <Text style={styles.label}>{t('play.tempo')}</Text>
            <Text style={styles.bpm}>{bpmAt(base, shownPct)} BPM <Text style={styles.sub}>{shownPct}%</Text></Text>
          </View>
          <View style={styles.row}>
            <Button label="−" kind="chip" accessibilityLabel={t('play.slower')} style={styles.round} onPress={() => changePct(pct - PCT_STEP)} />
            <TempoBar pct={pct} onChange={changePct} onPreview={setDraftPct} />
            <Button label="+" kind="chip" accessibilityLabel={t('play.faster')} style={styles.round} onPress={() => changePct(pct + PCT_STEP)} />
          </View>
        </View>
        <View style={[styles.toggles, landscape && styles.half]}>
          <SwitchRow label={t('play.muteMine')} hint={t('play.muteMineHint')} value={muteMine}
            onChange={on => (on && !playAll ? router.push('/pro?why=practice') : setMuteMine(on))} />
          <View style={styles.divider} />
          <SwitchRow label={t('wait.title')} hint={t(wait.status === 'denied' ? 'wait.denied' : wait.status === 'failed' ? 'wait.failed' : 'wait.hint')} value={waitOn}
            onChange={on => { if (on) take.setArmed(false); setWaitOn(on) }} />
          <View style={styles.divider} />
          <SwitchRow label={t('play.metronome')} value={metronome} onChange={setMetronome} />
          <View style={styles.divider} />
          <SwitchRow label={t('play.autoTempo')} hint={t('play.autoTempoHint')} value={autoTempo && canLoop}
            onChange={on => (on && !canLoop ? router.push('/pro?why=practice') : setAutoTempo(on))} />
          {!!user && (
            <>
              <View style={styles.divider} />
              <SwitchRow label={t(take.recording ? 'take.recording' : 'take.record')}
                hint={t(take.denied ? 'audio.micDenied' : playAll ? 'take.hint' : 'take.hintFree', { s: FREE_TAKE_SECONDS })}
                value={take.armed} onChange={on => { if (on) setWaitOn(false); take.setArmed(on) }} />
              {!!take.take && <Button label={t('take.listen')} kind="chip" onPress={() => void listenTake()} />}
            </>
          )}
        </View>
      </Sheet>
      {gameable && <PlayItSheet song={gameSong(id, source, trackIdx)} open={endOpen} onClose={() => setEndOpen(false)} />}
    </View>
  )
}

function orient(full: boolean): Promise<void> {
  return full ? ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE) : ScreenOrientation.unlockAsync()
}

const styles = StyleSheet.create({
  columns: { flex: 1, flexDirection: 'row' },
  dim: { opacity: 0.55 },
  waitBox: { position: 'absolute', top: 12, alignSelf: 'center', alignItems: 'center', gap: 2, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: 'rgba(13,18,32,0.85)' },
  waitText: { color: colors.strong, fontSize: 18, fontWeight: '700' },
  root: { flex: 1, backgroundColor: colors.bg },
  screen: { flex: 1, paddingHorizontal: 16, paddingBottom: 12, gap: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { color: colors.strong, fontSize: 17, fontWeight: '700' },
  sub: { color: colors.mute, fontSize: 13 },
  pressed: { opacity: 0.7 },
  preview: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44, paddingHorizontal: 14,
    borderRadius: 12, backgroundColor: 'rgba(125, 211, 252, 0.08)', borderWidth: 1, borderColor: 'rgba(125, 211, 252, 0.25)' },
  previewText: { color: colors.text, fontSize: 13 },
  previewCta: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingTop: 2 },
  wide: { flexDirection: 'row', paddingTop: 8 },
  side: { width: 232, gap: 12 },
  round44: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  fullTop: { position: 'absolute' },
  fullBar: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 20, backgroundColor: 'rgba(13, 18, 32, 0.82)' },
  sheetWide: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 16 },
  half: { width: '47%' },
  play: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  group: { gap: 10 },
  label: { color: colors.mute, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  bpm: { color: colors.strong, fontSize: 20, fontWeight: '700', fontVariant: ['tabular-nums'] },
  round: { width: 44, paddingHorizontal: 0 },
  toggles: { backgroundColor: colors.bg, borderRadius: 16, paddingHorizontal: 14 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
})
