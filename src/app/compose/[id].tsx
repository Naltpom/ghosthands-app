import { router, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { ActivityIndicator, Alert, AppState, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native'
import { FlatList } from 'react-native-gesture-handler'
import { useFrameCallback, useSharedValue } from 'react-native-reanimated'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { ApiError } from '../../lib/api'
import {
  clearBar, deleteBar, DYNAMICS, duplicateBar, dynamicOf, LANE_LIMB, LANE_PITCH, MAX_BARS, MAX_BPM, MIN_BPM,
  flipHand, heldCells, holdTo, paintCell, rebar, regrid, reviewState, stepsPerBar, tapTempo, TIME_SIGNATURES, toggleCell, toSheetNotes, velocityOf,
  type Cell, type Draft, type Dynamic, type Submission
} from '../../lib/compose'
import { deleteComposition, getComposition, saveComposition, shareComposition, shareLimit, unshareComposition } from '../../lib/compositions'
import { handOf, isSharp, noteName, pitchWindow } from '../../instruments/compose'
import { INSTRUMENT_KEYS, INSTRUMENTS, isPitched, PITCHED } from '../../instruments'
import type { Note } from '../../instruments/common/notes'
import { NotePlayer } from '../../instruments/common/player'
import { changeSound, editorPlayer, type Player } from '../../instruments/players'
import { Ensemble } from '../../orchestra/ensemble'
import { addTrack, mapTracks, MAX_TRACKS, removeTrack, setTrack, trackSheets, tracksOf } from '../../orchestra/tracks'
import { scoreOf } from '../../game/events'
import { TrackPills } from '../../orchestra/TrackPills'
import { SOUNDS, soundOf, storedSound } from '../../sounds/registry'
import { beatTimes, LANES, LIMB_COLORS, type Hit } from '../../lib/practice'
import type { Key } from '../../lib/i18n'
import { useSession } from '../../lib/session'
import { useT } from '../../lib/usePrefs'
import { exportMidi } from '../../create/exportMidi'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { BEAT_W, barHeight, GridBar, type GridHandlers, type GridLane } from '../../ui/GridBar'
import { Icon } from '../../ui/Icon'
import { SwitchRow } from '../../ui/SwitchRow'
import { PEEK_H, Sheet } from '../../ui/Sheet'
import { colors } from '../../ui/theme'

type SaveState = 'saved' | 'saving' | 'dirty' | 'offline' | 'pro'
const SAVE_LABEL: Record<SaveState, Key> = {
  saved: 'compose.saved', saving: 'compose.saving', dirty: 'compose.edited', offline: 'compose.offline', pro: 'compose.proToSave',
}
const HISTORY = 100
const DRUM_BG = ['#0F1729', '#0C1322']

/** Donne au lecteur les coups (batterie) ou les notes (instrument à hauteur) de la grille. */
function feed(p: Player, events: Hit[] | Note[], beats: number[], to?: number): void {
  if (p instanceof NotePlayer) p.update(events as Note[], beats, to)
  else p.update(events as Hit[], beats, to)
}

const draftOf = (c: Draft): Draft => ({ instrument: c.instrument, sound: c.sound ?? null, title: c.title, bpm: c.bpm, beats_per_bar: c.beats_per_bar, steps_per_beat: c.steps_per_beat, bars: c.bars, notes: c.notes, tracks: c.tracks ?? [] })

export default function Compose() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const compId = Number(id)
  const { entitlement } = useSession()
  const { t } = useT()
  const [locked, setLocked] = useState(false)
  const readOnly = locked && !entitlement.pro
  const creator = entitlement.plan === 'creator'
  const insets = useSafeAreaInsets()
  const [doc, setDoc] = useState<Draft | null>(null)
  const [submission, setSubmission] = useState<Submission | null>(null)
  const [shareUrl, setShareUrl] = useState<string | null>(null)
  const [error, setError] = useState(false)
  const [save, setSave] = useState<SaveState>('saved')
  const [retry, setRetry] = useState(0)
  const [dynamic, setDynamic] = useState<Dynamic>('normal')
  const [selected, setSelected] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [ready, setReady] = useState(false)
  const [metronome, setMetronome] = useState(false)
  const [width, setWidth] = useState(0)
  const [taps, setTaps] = useState<number[]>([])
  const [, rerender] = useReducer((x: number) => x + 1, 0)

  const [cur, setCur] = useState(0)
  const [adding, setAdding] = useState(false)
  const docRef = useRef<Draft | null>(null)
  docRef.current = doc
  const curRef = useRef(0)
  const tracks = useMemo(() => (doc ? tracksOf(doc) : []), [doc])
  /** La piste écrite ; `cur` peut dépasser un instant après une annulation qui retire une piste. */
  const at = cur < tracks.length ? cur : 0
  curRef.current = at
  const track = tracks[at]
  const dynRef = useRef(dynamic)
  dynRef.current = dynamic
  const [tool, setTool] = useState<'note' | 'hand' | 'hold'>('note')
  const [flash, setFlash] = useState<string | null>(null)
  useEffect(() => {
    if (!flash) return
    const id = setTimeout(() => setFlash(null), 1000)
    return () => clearTimeout(id)
  }, [flash])
  const toolRef = useRef(tool)
  toolRef.current = tool
  const version = useRef(1)
  const dirty = useRef(false)
  const saving = useRef(false)
  const past = useRef<Draft[]>([])
  const future = useRef<Draft[]>([])
  const paintMode = useRef<number | null>(null)
  const player = useRef<Ensemble | null>(null)
  const playingRef = useRef(false)
  playingRef.current = playing
  const list = useRef<FlatList<{ bar: number; cells: Cell[]; held: string[]; sig: string }>>(null)
  const follow = useRef(true)
  const playedBpm = useRef(0)

  const playStep = useSharedValue(-1)
  const anchor = useSharedValue(0)
  const stepMs = useSharedValue(125)
  const period = useSharedValue(16)
  const live = useSharedValue(false)

  useEffect(() => {
    getComposition(compId).then(c => {
      version.current = c.version
      setDoc(draftOf(c))
      setSubmission(c.submission)
      setShareUrl(c.share_url)
      setLocked(c.locked)
    }, () => setError(true))
  }, [compId])

  const key = track && isPitched(track.instrument) ? track.instrument : null
  const model = key ? PITCHED[key] : null
  const [low, setLow] = useState<number | null>(null)
  const pitches = useMemo(() => (model ? pitchWindow(model, low ?? model.start) : []), [model, low])

  const instruments = tracks.map(x => x.instrument).join(',')
  useEffect(() => {
    const d = docRef.current
    if (!d) return
    const p = new Ensemble(tracksOf(d).map(x => editorPlayer(isPitched(x.instrument) ? x.instrument : null, x.sound)), curRef.current)
    player.current = p
    setReady(false)
    p.load().then(() => setReady(true), () => setReady(false))
    return () => {
      p.release()
      player.current = null
      live.value = false
      playStep.value = -1
      setPlaying(false)
    }
  }, [instruments])
  useEffect(() => { if (cur >= tracks.length) setCur(0) }, [cur, tracks.length])

  const flush = useCallback(async () => {
    const d = docRef.current
    if (!d || !dirty.current || saving.current || readOnly) return
    dirty.current = false
    saving.current = true
    setSave('saving')
    try {
      const out = await saveComposition(compId, { ...d, title: d.title.trim() || t('compose.untitled') }, version.current)
      version.current = out.version
      setSubmission(out.submission)
      setSave(dirty.current ? 'dirty' : 'saved')
    } catch (e) {
      dirty.current = true
      if (e instanceof ApiError && e.status === 409) {
        version.current = (await getComposition(compId).catch(() => null))?.version ?? version.current
        setRetry(r => r + 1)
      } else if (e instanceof ApiError && e.status === 403) setSave('pro')
      else { setSave('offline'); setTimeout(() => setRetry(r => r + 1), 5000) }
    } finally {
      saving.current = false
    }
  }, [compId, readOnly, t])

  useEffect(() => {
    if (!dirty.current) return
    const t = setTimeout(() => void flush(), 900)
    return () => clearTimeout(t)
  }, [doc, retry, flush])

  useEffect(() => () => {
    const d = docRef.current
    if (d && dirty.current && !saving.current) void saveComposition(compId, { ...d, title: d.title.trim() || 'Untitled' }, version.current).catch(() => {})
  }, [compId])

  const change = useCallback((next: Draft, record = true) => {
    const cur = docRef.current
    if (!cur || next === cur) return
    if (record) {
      past.current.push(cur)
      if (past.current.length > HISTORY) past.current.shift()
      future.current = []
    }
    docRef.current = next
    dirty.current = true
    setDoc(next)
    setSave('dirty')
  }, [])

  const perBar = doc ? stepsPerBar(doc) : 16
  /** Coups (batterie) ou notes (instrument à hauteur) de chaque piste, pour son lecteur. */
  const events = useMemo<(Hit[] | Note[])[]>(() => (doc ? trackSheets(doc).map(s => {
    const score = scoreOf(s)
    return score.pitched ? score.notes : score.hits
  }) : []), [doc])
  const grid = useMemo(() => (doc ? toSheetNotes({ ...doc, notes: [] }) : null), [doc?.bpm, doc?.bars, doc?.beats_per_bar, doc?.steps_per_beat])
  const beats = useMemo(() => (grid ? beatTimes(grid) : []), [grid])
  const duration = grid?.duration ?? 0
  const feedAll = useCallback((p: Ensemble, to?: number) => {
    p.players.forEach((x, i) => feed(x, events[i] ?? [], i === p.lead ? beats : [], to))
  }, [events, beats])

  useFrameCallback(() => {
    'worklet'
    if (!live.value) return
    const steps = (Date.now() - anchor.value) / stepMs.value
    playStep.value = ((steps % period.value) + period.value) % period.value
  })

  const syncClock = useCallback((d: Draft) => {
    const p = player.current
    if (!p) return
    stepMs.value = (60000 / d.bpm) / d.steps_per_beat
    period.value = d.bars * stepsPerBar(d)
    anchor.value = Date.now() - p.songTime() * 1000
  }, [anchor, period, stepMs])

  const start = useCallback(async (from = 0) => {
    const p = player.current
    const d = docRef.current
    if (!p || !d) return
    feedAll(p)
    await p.play({ from, loopStart: 0, to: duration, rate: 1, muted: [], metronome, loop: true, gapless: true })
    syncClock(d)
    playedBpm.current = d.bpm * 10 + d.steps_per_beat
    live.value = true
    follow.current = true
    setPlaying(true)
  }, [feedAll, duration, metronome, syncClock, live])

  useEffect(() => {
    const p = player.current
    if (!p || p.lead === at) return
    p.lead = at
    if (playingRef.current) void start(p.songTime())
  }, [at])

  const stop = useCallback(() => {
    player.current?.stop()
    live.value = false
    playStep.value = -1
    setPlaying(false)
  }, [live, playStep])

  useEffect(() => {
    const sub = AppState.addEventListener('change', s => { if (s !== 'active' && playingRef.current) stop() })
    return () => sub.remove()
  }, [stop])

  useEffect(() => {
    if (!playing || !doc) return
    const p = player.current
    if (!p) return
    if (playedBpm.current !== doc.bpm * 10 + doc.steps_per_beat) {
      playedBpm.current = doc.bpm * 10 + doc.steps_per_beat
      void start(0)
      return
    }
    feedAll(p, duration)
    syncClock(doc)
  }, [feedAll, duration])

  useEffect(() => { if (playingRef.current) void start(0) }, [metronome])

  useEffect(() => {
    if (!playing) return
    let last = -1
    const timer = setInterval(() => {
      const d = docRef.current
      if (!follow.current || !d) return
      const bar = Math.floor(playStep.value / stepsPerBar(d))
      if (bar >= 0 && bar !== last && bar < d.bars) {
        last = bar
        list.current?.scrollToIndex({ index: bar, viewPosition: 0, animated: true })
      }
    }, 250)
    return () => clearInterval(timer)
  }, [playing, playStep])

  const on = useMemo<GridHandlers>(() => {
    const per = () => stepsPerBar(docRef.current!)
    const current = () => (docRef.current ? tracksOf(docRef.current)[curRef.current] : null)
    const write = (notes: Cell[], record = true) => {
      const d = docRef.current
      const t = current()
      if (d && t && notes !== t.notes) change(setTrack(d, curRef.current, { ...t, notes }), record)
    }
    const audition = (lane: number, velocity: number) => {
      const t = current()
      if (t && !playingRef.current) void player.current?.leader.hit(isPitched(t.instrument) ? lane : LANE_PITCH[lane], velocity)
    }
    return {
      toggle: (step, lane) => {
        const t = current()
        if (!t) return
        const split = isPitched(t.instrument) ? PITCHED[t.instrument].split : 0
        if (toolRef.current === 'hand' && split) return write(flipHand(t.notes, step, lane, split))
        if (toolRef.current === 'hold' && isPitched(t.instrument)) return write(holdTo(t.notes, step, lane))
        const velocity = velocityOf(dynRef.current)
        const notes = toggleCell(t.notes, step, lane, velocity)
        if (notes.length >= t.notes.length) audition(lane, velocity)
        write(notes)
      },
      paintStart: (step, lane) => {
        const t = current()
        if (!t) return
        const velocity = velocityOf(dynRef.current)
        const here = t.notes.find(c => c[0] === step && c[1] === lane)
        paintMode.current = here && dynamicOf(here[2]) === dynRef.current ? null : velocity
        if (paintMode.current !== null) audition(lane, velocity)
        write(paintCell(t.notes, step, lane, paintMode.current))
      },
      paint: (step, lane) => {
        const t = current()
        if (t) write(paintCell(t.notes, step, lane, paintMode.current), false)
      },
      select: bar => setSelected(bar),
      duplicate: bar => {
        const d = docRef.current
        if (!d || d.bars >= MAX_BARS) return
        change({ ...mapTracks(d, n => duplicateBar(n, bar, per())), bars: d.bars + 1 })
        setSelected(bar + 1)
      },
      clear: bar => {
        const t = current()
        if (t) write(clearBar(t.notes, bar, per()))
      },
      remove: bar => {
        const d = docRef.current
        if (!d || d.bars <= 1) return
        change({ ...mapTracks(d, n => deleteBar(n, bar, per())), bars: d.bars - 1 })
        setSelected(null)
      },
    }
  }, [change])

  const undo = () => {
    const prev = past.current.pop()
    if (!prev || !docRef.current) return
    future.current.push(docRef.current)
    change(prev, false)
    rerender()
  }
  const redo = () => {
    const next = future.current.pop()
    if (!next || !docRef.current) return
    past.current.push(docRef.current)
    change(next, false)
    rerender()
  }

  const bars = useMemo(() => {
    if (!doc) return []
    const notes = track?.notes ?? []
    const groups = Array.from({ length: doc.bars }, () => [] as Cell[])
    const holds = Array.from({ length: doc.bars }, () => [] as string[])
    for (const c of notes) {
      const b = Math.floor(c[0] / perBar)
      if (b < doc.bars) groups[b].push(c)
    }
    for (const k of heldCells(notes)) {
      const b = Math.floor(Number(k.split(':')[0]) / perBar)
      if (b < doc.bars) holds[b].push(k)
    }
    return groups.map((cells, bar) => ({ bar, cells, held: holds[bar],
      sig: `${doc.steps_per_beat}|${cells.map(c => c.join(',')).join(';')}|${holds[bar].join(';')}` }))
  }, [track?.notes, doc?.bars, doc?.steps_per_beat, perBar])

  const laneList = useMemo<GridLane[]>(() => (model
    ? pitches.map(p => {
      const colorOf = (hand: 0 | 1) => model.parts.find(x => x.id === model.hands[hand])?.color ?? colors.accent
      const hand = handOf(model, p)
      return { value: p, name: noteName(p), bg: isSharp(p) ? '#0A101D' : '#111A2E', color: colorOf(hand), alt: colorOf(hand ? 0 : 1) }
    })
    : LANES.map((_, i) => ({ value: i, name: t(`lane.${i}` as Key), color: LIMB_COLORS[LANE_LIMB[i]], bg: DRUM_BG[i % 2] }))), [model, pitches, t])

  const handTint = model?.parts.find(x => x.id === model.hands[0])?.color

  const leave = async (to: () => void) => {
    stop()
    await flush()
    to()
  }

  const confirmDelete = () => Alert.alert(t('compose.deleteTitle'), t('compose.deleteText'), [
    { text: t('compose.cancel'), style: 'cancel' },
    { text: t('compose.deleteOk'), style: 'destructive', onPress: async () => {
      stop()
      dirty.current = false
      await deleteComposition(compId).catch(() => {})
      router.back()
    } },
  ])

  const lanes: GridLane[] = laneList
  if (error) return <SafeAreaView style={styles.center}><BackButton /><Text style={styles.sub}>{t('common.songError')}</Text></SafeAreaView>
  if (!doc) return <SafeAreaView style={styles.center}><BackButton /><ActivityIndicator color={colors.accent} /></SafeAreaView>

  const colW = width > 0 ? Math.floor((width - BEAT_W) / lanes.length) : 0
  const h = barHeight(perBar)
  const instrument = key ?? 'batterie'
  const pickSound = (s: string) => {
    change(setTrack(doc, at, { ...track, sound: storedSound(instrument, s) }), false)
    const p = player.current?.leader
    if (p) void changeSound(p, key, s).then(() => p.hit(model ? model.start + 7 : 38, 96))
  }
  const pickTrack = (i: number) => {
    setCur(i)
    setLow(null)
    setTool('note')
    setSelected(null)
  }
  const newTrack = (instrument: string) => {
    setAdding(false)
    change(addTrack(doc, instrument))
    pickTrack(tracks.length)
  }
  const dropTrack = () => Alert.alert(t('orchestra.removeTitle', { name: t(INSTRUMENTS[instrument].label) }), t('orchestra.removeText'), [
    { text: t('compose.cancel'), style: 'cancel' },
    { text: t('compose.deleteOk'), style: 'destructive', onPress: () => {
      change(removeTrack(doc, at))
      pickTrack(Math.max(0, at - 1))
    } },
  ])
  const canAdd = !readOnly && entitlement.pro && tracks.length < MAX_TRACKS
  const hasNotes = tracks.some(x => x.notes.length > 0)
  const setBpm = (bpm: number) => change({ ...doc, bpm: Math.round(Math.min(MAX_BPM, Math.max(MIN_BPM, bpm))) }, false)
  const tap = () => {
    const now = Date.now()
    const next = [...taps.filter(t => now - t < 3000), now]
    setTaps(next)
    const bpm = tapTempo(next)
    if (bpm) setBpm(bpm)
  }
  const submitted = submission ? t(`compose.state.${reviewState(submission)}`) : null
  const barCount = doc.bars > 1 ? t('compose.barsN', { n: doc.bars }) : t('compose.bars1')

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={[styles.screen, { paddingBottom: PEEK_H + insets.bottom + 8 }]}>
        <View style={styles.top}>
          <BackButton />
          <View style={{ flex: 1, minWidth: 0 }}>
            <TextInput value={doc.title} editable={!readOnly} maxLength={80} placeholder={t('compose.untitled')} placeholderTextColor={colors.mute}
              onChangeText={title => change({ ...doc, title }, false)} accessibilityLabel={t('compose.songTitle')} style={styles.title} />
            <Text style={[styles.status, save === 'pro' || save === 'offline' ? { color: '#FCA5A5' } : null]}
              accessibilityLiveRegion="polite">{t(readOnly ? 'compose.readOnly' : SAVE_LABEL[save])}</Text>
          </View>
          {!readOnly && (
            <View style={styles.history}>
              <IconButton icon="undo" label={t('compose.undo')} disabled={!past.current.length} onPress={undo} />
              <IconButton icon="redo" label={t('compose.redo')} disabled={!future.current.length} onPress={redo} />
            </View>
          )}
        </View>

        {readOnly && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/pro?why=import')} style={styles.banner}>
            <Text style={styles.bannerText}>{t('compose.readOnlyBanner')}</Text>
            <Text style={styles.bannerCta}>{t('play.goPro')}</Text>
          </Pressable>
        )}

        {(tracks.length > 1 || canAdd) && (
          <TrackPills instruments={tracks.map(x => x.instrument)} current={at} onPick={pickTrack}
            actions={canAdd ? [{ icon: 'plus', label: t('orchestra.add'), on: adding, onPress: () => setAdding(a => !a) }] : []} />
        )}
        {adding && (
          <View style={styles.wrap} accessibilityLabel={t('orchestra.addTitle')}>
            {INSTRUMENT_KEYS.map(k => (
              <Button key={k} label={t(INSTRUMENTS[k].label)} kind="chip" icon={<Icon name={k} size={16} color={colors.text} />} onPress={() => newTrack(k)} />
            ))}
          </View>
        )}
        {model && (
          <View style={styles.octaves}>
            <IconButton icon="undo" glyph="‹" label={t('compose.octaveDown')} disabled={pitches[0] <= model.range[0]}
              onPress={() => setLow(Math.max(model.range[0], pitches[0] - 12))} />
            <Text style={styles.octaveText}>{t('compose.octave', { from: noteName(pitches[0]), to: noteName(pitches[pitches.length - 1]) })}</Text>
            <IconButton icon="redo" glyph="›" label={t('compose.octaveUp')} disabled={pitches[pitches.length - 1] >= model.range[1]}
              onPress={() => setLow(Math.min(model.range[1] - 11, pitches[0] + 12))} />
          </View>
        )}
        <View style={styles.lanes} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
          <View style={{ width: BEAT_W }} />
          {colW > 0 && lanes.map((lane, i) => (
            <Pressable key={lane.value} accessibilityRole="button" accessibilityLabel={t('compose.hear', { name: lane.name })}
              onPress={() => void player.current?.leader.hit(model ? lane.value : LANE_PITCH[lane.value], 96)}
              style={[styles.lane, { width: colW }, model && isSharp(lane.value) && styles.sharp]}>
              <View style={[styles.dot, { backgroundColor: lane.color }]} />
              <Text style={styles.laneText} numberOfLines={1} adjustsFontSizeToFit>
                {model ? noteName(lane.value).replace(/-?\d+$/, '') : t(`compose.lane${i}` as Key)}
              </Text>
            </Pressable>
          ))}
        </View>

        {colW > 0 && (
          <FlatList ref={list} data={bars} keyExtractor={b => String(b.bar)} style={{ flex: 1 }}
            getItemLayout={(_, index) => ({ length: h, offset: h * index, index })}
            initialNumToRender={2} windowSize={5} maxToRenderPerBatch={2} removeClippedSubviews
            onScrollBeginDrag={() => { follow.current = false }}
            renderItem={({ item }) => (
              <GridBar bar={item.bar} cells={item.cells} held={item.held} lanes={lanes} sig={item.sig} perBar={perBar} stepsPerBeat={doc.steps_per_beat} colW={colW}
                selected={selected === item.bar} readOnly={readOnly} canRemove={doc.bars > 1} playStep={playStep} on={on} />
            )}
            ListFooterComponent={readOnly || doc.bars >= MAX_BARS ? undefined : (
              <View style={styles.footer}>
                <Button label={t('compose.addBar')} kind="chip" icon={<Icon name="plus" size={16} color={colors.text} />}
                  onPress={() => { change({ ...doc, bars: doc.bars + 1 }); setTimeout(() => list.current?.scrollToEnd({ animated: true }), 50) }} />
                <Button label={t('compose.repeatBar')} kind="chip" icon={<Icon name="copy" size={16} color={colors.text} />}
                  onPress={() => { on.duplicate(doc.bars - 1); setTimeout(() => list.current?.scrollToEnd({ animated: true }), 50) }} />
              </View>
            )} />
        )}

        <View style={styles.bar}>
          <Pressable accessibilityRole="button" accessibilityLabel={playing ? t('compose.stop') : t('play.play')} accessibilityState={{ disabled: !ready, busy: !ready }}
            disabled={!ready} onPress={() => (playing ? stop() : void start(0))} style={({ pressed }) => [styles.play, pressed && { opacity: 0.75 }]}>
            {!ready ? <ActivityIndicator color={colors.bg} /> : <Icon name={playing ? 'stop' : 'play'} size={26} color={colors.bg} />}
          </Pressable>
          {!readOnly && (
            <View style={styles.dynamics} accessibilityRole="radiogroup" accessibilityLabel={t('compose.strength')}>
              {DYNAMICS.map(d => (
                <Pressable key={d.id} accessibilityRole="radio" accessibilityLabel={t(`compose.${d.id}`)} accessibilityState={{ checked: dynamic === d.id }}
                  onPress={() => { setDynamic(d.id); setFlash(t(`compose.${d.id}`)) }} style={[styles.square, dynamic === d.id && styles.on]}>
                  <View style={[styles.dynMark, styles[`mark_${d.id}`], dynamic === d.id && { backgroundColor: colors.bg }]} />
                </Pressable>
              ))}
            </View>
          )}
          {!readOnly && model && (
            <View style={styles.dynamics}>
              {!!model.split && <ToolSwitch on={tool === 'hand'} icon="hand" tint={handTint} a11y={t('compose.handMode')} hint={t('compose.handHint')}
                onPress={() => { setTool(x => (x === 'hand' ? 'note' : 'hand')); setFlash(t('compose.hand')) }} />}
              <ToolSwitch on={tool === 'hold'} icon="hold" a11y={t('compose.holdMode')} hint={t('compose.holdHint')}
                onPress={() => { setTool(x => (x === 'hold' ? 'note' : 'hold')); setFlash(t('compose.hold')) }} />
            </View>
          )}
          {flash && <View style={styles.flashBox} pointerEvents="none"><Text style={styles.flash} importantForAccessibility="no">{flash}</Text></View>}
        </View>
      </SafeAreaView>

      <Sheet title={t('compose.settings')} summary={[t('compose.summary', { bpm: doc.bpm, beats: doc.beats_per_bar, bars: barCount }), submitted].filter(Boolean).join(' · ')}>
        {!readOnly && (
          <>
            <View style={styles.card}>
              <View style={styles.group}>
                <Text style={styles.label}>{t('sound.label')}</Text>
                <View style={styles.wrap}>
                  {SOUNDS[instrument].map(s => (
                    <Button key={s} label={t(`sound.${s}` as Key)} kind={soundOf(instrument, track.sound) === s ? 'chipOn' : 'chip'} onPress={() => pickSound(s)} />
                  ))}
                </View>
                <Text style={styles.timeHint}>{t('compose.timeHint')}</Text>
              </View>
              <View style={styles.group}>
                <Text style={styles.label}>{t('compose.tempo')}</Text>
                <View style={styles.tempo}>
                  <Button label="−" kind="chip" accessibilityLabel={t('play.slower')} style={styles.step} onPress={() => setBpm(doc.bpm - 2)} />
                  <Text style={styles.bpm} accessibilityLiveRegion="polite">{doc.bpm} <Text style={styles.unit}>BPM</Text></Text>
                  <Button label="+" kind="chip" accessibilityLabel={t('play.faster')} style={styles.step} onPress={() => setBpm(doc.bpm + 2)} />
                </View>
                <Button label={t('compose.tap')} kind="chip" accessibilityLabel={t('compose.tapLabel')} onPress={tap} />
              </View>
              <SwitchRow value={metronome} onChange={setMetronome} label={t('compose.metronome')} />
            </View>
            <View style={styles.card}>
              <View style={styles.group}>
                <Text style={styles.label}>{t('compose.time')}</Text>
                <View style={styles.segments}>
                  {TIME_SIGNATURES.map(n => (
                    <Button key={n} label={`${n}/4`} kind={doc.beats_per_bar === n ? 'chipOn' : 'chip'} style={styles.segment}
                      onPress={() => n !== doc.beats_per_bar && change({ ...mapTracks(doc, notes => rebar(notes, doc.steps_per_beat, doc.beats_per_bar, n)), beats_per_bar: n })} />
                  ))}
                </View>
              </View>
              <View style={styles.group}>
                <Text style={styles.label}>{t('compose.grid')}</Text>
                <View style={styles.segments}>
                  {([[4, 'compose.sixteenths'], [3, 'compose.triplets']] as const).map(([spb, label]) => (
                    <Button key={spb} label={t(label)} kind={doc.steps_per_beat === spb ? 'chipOn' : 'chip'} style={styles.segment}
                      onPress={() => spb !== doc.steps_per_beat && change({ ...mapTracks(doc, notes => regrid(notes, doc.steps_per_beat, spb)), steps_per_beat: spb })} />
                  ))}
                </View>
              </View>
            </View>
          </>
        )}
        {readOnly && <View style={styles.card}><SwitchRow value={metronome} onChange={setMetronome} label={t('compose.metronome')} /></View>}
        <View style={styles.list}>
          <ActionRow icon="play" label={t('compose.practice')} disabled={!hasNotes}
            onPress={() => void leave(() => router.push({ pathname: '/play/[id]', params: { id, source: 'mine' } }))} />
          {!readOnly && (
            <ActionRow icon="send" label={t('compose.suggestLabel')} detail={submitted ?? undefined} disabled={!doc.notes.length}
              onPress={() => void leave(() => router.push({ pathname: '/compose/submit', params: { id } }))} />
          )}
          <ActionRow icon="share" label={t('share.share')}
            onPress={() => void leave(async () => {
              const url = shareUrl ?? await shareComposition(compId).catch(e => {
                if (e instanceof ApiError && e.status === 403) router.push(shareLimit(e) ? '/pro?why=share' : '/pro?why=import')
                return null
              })
              if (!url) return
              setShareUrl(url)
              await Share.share({ message: t('share.message', { title: doc.title, url }) }).catch(() => {})
            })}>
            {shareUrl && <Button label={t('share.stop')} kind="chip" onPress={() => void unshareComposition(compId).then(() => setShareUrl(null), () => {})} />}
          </ActionRow>
          <ActionRow icon={creator ? 'note' : 'lock'} label={t('compose.exportMidi')} detail={creator ? undefined : t('compose.exportMidiPro')}
            disabled={!doc.notes.length} last
            onPress={() => (creator ? void exportMidi(doc).catch(() => Alert.alert(t('common.error'))) : router.push('/pro?why=midi'))} />
        </View>
        <View style={styles.list}>
          {!readOnly && entitlement.pro && tracks.length > 1 && <ActionRow icon="trash" label={t('orchestra.remove')} danger onPress={dropTrack} />}
          <ActionRow icon="trash" label={t('compose.delete')} danger last onPress={confirmDelete} />
        </View>
      </Sheet>
    </View>
  )
}

function IconButton({ icon, glyph, label, disabled, onPress }: { icon: 'undo' | 'redo'; glyph?: string; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.iconBtn, disabled && { opacity: 0.35 }, pressed && { opacity: 0.7 }]}>
      {glyph ? <Text style={styles.glyph}>{glyph}</Text> : <Icon name={icon} size={20} color={colors.text} />}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  timeHint: { color: colors.mute, fontSize: 13 },
  root: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 20 },
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 12, gap: 10 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 4 },
  title: { color: colors.strong, fontSize: 20, fontWeight: '700', padding: 0 },
  status: { color: colors.mute, fontSize: 12, marginTop: 2 },
  sub: { color: colors.mute, fontSize: 15 },
  history: { flexDirection: 'row', gap: 4 },
  iconBtn: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  banner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 14,
    borderRadius: 12, backgroundColor: 'rgba(125, 211, 252, 0.08)', borderWidth: 1, borderColor: 'rgba(125, 211, 252, 0.25)' },
  bannerText: { color: colors.text, fontSize: 13, flex: 1 },
  bannerCta: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  lanes: { flexDirection: 'row', height: 44, borderBottomWidth: 1, borderColor: colors.line },
  lane: { alignItems: 'center', justifyContent: 'center', gap: 4 },
  sharp: { backgroundColor: '#0A101D' },
  octaves: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  octaveText: { color: colors.text, fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  glyph: { color: colors.text, fontSize: 26, lineHeight: 28, fontWeight: '500' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  laneText: { color: '#CBD5E1', fontSize: 10, fontWeight: '600' },
  footer: { flexDirection: 'row', gap: 8, justifyContent: 'center', paddingVertical: 18 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  play: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  dynamics: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 999, padding: 4, gap: 4 },
  square: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: colors.text },
  flashBox: { position: 'absolute', left: 0, right: 0, bottom: 64, alignItems: 'center' },
  flash: { color: colors.strong, fontSize: 13, fontWeight: '700', paddingHorizontal: 12,
    paddingVertical: 6, borderRadius: 999, backgroundColor: colors.raised, overflow: 'hidden' },
  dynMark: { borderRadius: 3, backgroundColor: colors.mute },
  mark_ghost: { width: 6, height: 6, opacity: 0.6 },
  mark_normal: { width: 9, height: 9 },
  mark_accent: { width: 11, height: 11, borderWidth: 1.5, borderColor: colors.strong },
  group: { gap: 10 },
  label: { color: colors.mute, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { backgroundColor: colors.bg, borderRadius: 16, padding: 14, gap: 18 },
  tempo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  step: { width: 48, minHeight: 48, paddingHorizontal: 0 },
  bpm: { color: colors.strong, fontSize: 28, fontWeight: '700', fontVariant: ['tabular-nums'] },
  unit: { color: colors.mute, fontSize: 14, fontWeight: '600' },
  segments: { flexDirection: 'row', gap: 6 },
  segment: { flex: 1, paddingHorizontal: 0 },
  list: { backgroundColor: colors.bg, borderRadius: 16, paddingHorizontal: 14 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actionLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  actionMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56 },
  actionText: { fontSize: 15, fontWeight: '600' },
  actionDetail: { color: colors.mute, fontSize: 12 },
})

interface ActionProps { icon: 'play' | 'send' | 'share' | 'trash' | 'note' | 'lock'; label: string; detail?: string; danger?: boolean; disabled?: boolean; last?: boolean
  onPress: () => void; children?: ReactNode }

function ActionRow({ icon, label, detail, danger, disabled, last, onPress, children }: ActionProps) {
  const color = danger ? colors.danger : colors.text
  return (
    <View style={[styles.action, !last && styles.actionLine, disabled && { opacity: 0.4 }]}>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
        style={({ pressed }) => [styles.actionMain, pressed && { opacity: 0.7 }]}>
        <Icon name={icon} size={20} color={color} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.actionText, { color }]} numberOfLines={1}>{label}</Text>
          {!!detail && <Text style={styles.actionDetail} numberOfLines={1}>{detail}</Text>}
        </View>
        {!children && !danger && <Icon name="next" size={18} color={colors.mute} />}
      </Pressable>
      {children}
    </View>
  )
}

function ToolSwitch({ on, icon, tint = colors.text, a11y, hint, onPress }: { on: boolean; icon: 'hand' | 'hold'; tint?: string; a11y: string; hint: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={a11y} accessibilityHint={hint} accessibilityState={{ checked: on }}
      onPress={onPress} style={[styles.square, on && styles.on]}>
      <Icon name={icon} size={22} color={on ? colors.bg : tint} />
    </Pressable>
  )
}
