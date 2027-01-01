import { router, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, AppState, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type GestureResponderEvent } from 'react-native'
import { useSharedValue, withTiming } from 'react-native-reanimated'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { challengeSong, gameSong, getBoard, listChallenges, songParams, startRun, submitScore, type Challenge, type Pay } from '../../game/api'
import { AdOffer } from '../../ads/AdOffer'
import { getAdState } from '../../ads/api'
import { track } from '../../telemetry'
import { songKey } from '../../telemetry/queue'
import { formatScore, type Board } from '../../game/board'
import { loadBests, saveBest } from '../../game/bests'
import { hitLine } from '../../game/draw'
import { autoPart, gameEvents, scoreOf } from '../../game/events'
import { GameStage } from '../../game/GameStage'
import { BoardHints, BoardShort } from '../../game/Leaderboard'
import { GameSwitch, ScreenSwitch } from '../../game/LevelPicker'
import { MODE } from '../../game/modes'
import { buildCalls, callAt, type CallKey } from '../../game/slide/calls'
import { decorFor, rideDecor } from '../../game/slide/decors'
import { SlideHud } from '../../game/slide/SlideHud'
import { SlideStage } from '../../game/slide/SlideStage'
import type { LaneCount } from '../../game/slide/track'
import { useSlideArt } from '../../game/slide/useSlideArt'
import { buildTaps, GameScore, isHard, isSlide, isSpeedrun, LANE_COUNT, lanesOf, LEVELS, multiplier, SLIDES, Speedrun, switchTo, TILES, type Bests, type Grade, type Level, type Tap } from '../../game/model'
import type { Clock } from '../../instruments/common/useSongNow'
import { NotePlayer } from '../../instruments/common/player'
import { INSTRUMENTS, isInstrument } from '../../instruments'
import { accompaniment, createPlayer, type Player } from '../../instruments/players'
import { canPlayAll } from '../../lib/access'
import { ApiError } from '../../lib/api'
import { recordPractice, refreshProgress, useProgress } from '../../progress/store'
import { coverUri } from '../../lib/catalog'
import { loadTracks, type SongSource } from '../../lib/songSource'
import { TrackPills } from '../../orchestra/TrackPills'
import { formatTime } from '../../lib/practice'
import type { PlayOptions } from '../../lib/drums'
import type { SheetNotes } from '../../lib/practice'
import { lockDefault, lockLandscape } from '../../lib/orientation'
import { useSession } from '../../lib/session'
import { usePrefs, useT } from '../../lib/usePrefs'
import { tileTime, touchLag } from '../../game/calibrate'
import { songUrl } from '../../scoreshare/card'
import { shareScore } from '../../scoreshare/share'
import { SITE_URL } from '../../lib/config'
import { BackButton } from '../../ui/BackButton'
import { laneAlpha } from '../../instruments/common/stage'
import { SongBackdrop } from '../../ui/SongBackdrop'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { colors, fonts } from '../../ui/theme'

type Phase = 'menu' | 'play' | 'paused' | 'end'
interface Hud { score: number; combo: number; grade: Grade | 'penalty' | null; seq: number }
interface Result { level: Level; score: number; stars: number; accuracy: number; perfect: number; good: number; miss: number; bestCombo: number; mistakes: number; dead: boolean; newBest: boolean }
interface Run { s: Speedrun; startMs: number | null }

const SPAN: Record<Level, number> = { slide: 2.6, slide3: 2.6, slide4: 2.6, slide_death: 2.6, slide_speed: 2.6, easy: 1.7, normal: 1.35, hard: 1.05, deathmatch: 1.05, speedrun: 5 }
const TICK_MS = 40
/** Silence avant la partie (s) quand l'écran bascule : le temps de tourner le téléphone. */
const TURN_S = 1.5
/** Ignorer les touchers à la fin (ms) : les boutons tombent sous les zones de tap, le dernier geste de la partie en lancerait un. */
const END_GUARD_MS = 700
/** Glisse : un feu d'artifice toutes les tant de touches réussies d'affilée. */
const CHEER_EVERY = 20
/** L'affichage extrapole l'heure du morceau ; on le recale sur l'horloge audio quelques fois par seconde. */
const RESYNC_TICKS = 6
const GRADE_COLOR: Record<Grade | 'penalty', string> = {
  perfect: colors.strong, good: colors.accent, hold: colors.free, miss: colors.danger, broken: colors.danger, penalty: colors.danger,
}
const SUBSCRIBERS: Level[] = ['deathmatch', 'speedrun', 'slide_death', 'slide_speed']
/** Speedrun en Glisse : écart entre deux palets, en secondes de piste. */
const SLIDE_STEP = 0.35
/** Le palet à toucher attend un peu devant sa cible : dessus, la main le cacherait. */
const SLIDE_LEAD = 0.18

export default function Game() {
  const { id, level: asked, source, track: askedTrack } = useLocalSearchParams<{ id: string; level?: string; source?: SongSource; track?: string }>()
  const [trackIdx, setTrackIdx] = useState(Number(askedTrack) || 0)
  const song = useMemo(() => gameSong(id, source, trackIdx), [id, source, trackIdx])
  const bestKey = song.kind === 'post' ? `post-${id}${song.track ? `-${song.track}` : ''}` : id
  const { entitlement, user, signIn } = useSession()
  const subscribed = canPlayAll(entitlement)
  const [playAll, setPlayAll] = useState(subscribed)
  const navigation = useNavigation()
  const { t } = useT()
  const [sheets, setSheets] = useState<SheetNotes[] | null>(null)
  const data = sheets?.[trackIdx] ?? null
  const [error, setError] = useState(false)
  const [ready, setReady] = useState(false)
  const [level, setLevel] = useState<Level>(LEVELS.includes(asked as Level) ? asked as Level : 'normal')
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [phase, setPhase] = useState<Phase>('menu')
  const prefs = usePrefs()
  const latency = useRef(prefs.latencyMs)
  const startedAt = useRef(0)
  const endedAt = useRef(0)
  const window = useWindowDimensions()
  const wide = window.width > window.height
  const insets = useSafeAreaInsets()
  latency.current = prefs.latencyMs
  const clockOf = (p: { clock: () => Clock }): Clock => { const c = p.clock(); return { ...c, song: tileTime(c.song, latency.current) } }
  const [bests, setBests] = useState<Bests>({})
  /** Niveaux Difficile dont l'essai gratuit du jour est joué. */
  const [tried, setTried] = useState<Level[]>([])
  const setTrial = (hard: Level, left: boolean) => setTried(all => [...all.filter(l => l !== hard), ...(left ? [] : [hard])])
  const [hud, setHud] = useState<Hud>({ score: 0, combo: 0, grade: null, seq: 0 })
  const [elapsed, setElapsed] = useState(0)
  const [progress, setProgress] = useState(0)
  const [help, setHelp] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [stage, setStage] = useState({ x: 0, w: 0, h: 0 })
  const [board, setBoard] = useState<Board | null>(null)
  const player = useRef<Player | null>(null)
  const game = useRef<GameScore | null>(null)
  const run = useRef<Run | null>(null)
  const runToken = useRef<string | null>(null)
  const opts = useRef<PlayOptions | null>(null)
  const fingers = useRef(new Map<number, number>())
  const phaseRef = useRef(phase)
  const enter = (next: Phase) => { phaseRef.current = next; setPhase(next) }
  const marks = useSharedValue<number[]>([])
  const presses = useSharedValue<number[]>(new Array(LANE_COUNT).fill(-99))
  const cursor = useSharedValue(0)
  const clock = useSharedValue<Clock>({ wallMs: Date.now(), song: 0, rate: 0 })
  const cheer = useSharedValue(-99)
  const struck = useSharedValue(-99)
  const setClock = (c: Clock) => { clock.value = c }
  const pressAt = useRef<number[]>(new Array(LANE_COUNT).fill(-99))
  const press = (lane: number, at: number) => {
    pressAt.current = pressAt.current.map((v, i) => (i === lane ? at : v))
    presses.value = pressAt.current
  }
  const sent = useRef(new Uint8Array(0))
  const resetMarks = (m: Uint8Array) => {
    sent.current = Uint8Array.from(m)
    marks.value = Array.from(m)
  }
  const speedrun = isSpeedrun(level)
  const sliding = isSlide(level)
  const step = sliding ? SLIDE_STEP : 1
  const decor = rideDecor(data?.decor) ?? decorFor(Number(id))
  const art = useSlideArt(sliding && data ? decor : null)
  const [call, setCall] = useState<CallKey | null>(null)

  useEffect(() => {
    loadTracks(id, source === 'community' ? source : undefined, playAll, (a, b) => t('compose.barsRange', { a, b })).then(all => {
      setSheets(all)
      setTrackIdx(i => (i < all.length ? i : 0))
    }, () => setError(true))
    void loadBests().then(setBests)
  }, [id, source, playAll])

  // Un abonnement qui change recharge le morceau et son lecteur, ce qui finirait la partie en cours : il attend sa fin.
  useEffect(() => { if (phase === 'menu' || phase === 'end') setPlayAll(subscribed) }, [phase, subscribed])

  // Depuis iOS 26, glisser le doigt n'importe où sur l'écran revient en arrière : un toucher qui dérape quitterait la partie.
  useEffect(() => { navigation.setOptions({ gestureEnabled: phase !== 'play' }) }, [navigation, phase])

  // Le score de fin reste dans le sens de la partie : rejouer ne fait pas retourner le téléphone.
  const landscape = prefs.gameScreen === 'landscape' && phase !== 'menu'
  useFocusEffect(useCallback(() => {
    if (!landscape) return
    lockLandscape().catch(() => {})
    return () => { lockDefault().catch(() => {}) }
  }, [landscape]))

  const loadChallenges = useCallback(() => { if (user) listChallenges().then(setChallenges, () => {}) }, [user])
  useEffect(loadChallenges, [loadChallenges])

  useEffect(() => {
    setBoard(null)
    getBoard(song, level).then(setBoard, () => {})
  }, [song, level, user])

  useEffect(() => { if (board?.hard_trial_left !== undefined) setTrial(switchTo('hard', isSlide(board.level)), board.hard_trial_left) }, [board])

  const score = useMemo(() => (data ? scoreOf(data) : null), [data])
  const taps = useMemo(() => (score ? buildTaps(gameEvents(score), level) : []), [score, level])
  const calls = useMemo(() => (sliding && !speedrun ? buildCalls(taps, lanesOf(level)) : []), [taps, sliding, speedrun, level])
  const shown = useMemo((): Tap[] => (speedrun ? taps.map((tap, i) => ({ ...tap, t: i * step + (sliding ? SLIDE_LEAD : 0) })) : taps), [taps, speedrun, sliding, step])
  useEffect(() => { resetMarks(new Uint8Array(taps.length)) }, [taps])
  const end = data ? Math.min(data.duration, taps.reduce((m, tap) => Math.max(m, tap.t + tap.d), 0) + 1.5) : 0
  // L'API n'ouvre l'essai Difficile que sur un morceau entier, jamais sur un extrait.
  const whole = !!data?.full
  const closed = (l: Level) => !subscribed && (SUBSCRIBERS.includes(l) || (isHard(l) && (!whole || !user || tried.includes(l))))
  const locked = closed(level)
  const wallet = useProgress()
  const canPay = locked && !!user && whole
  useEffect(() => { if (canPay) void refreshProgress() }, [canPay])
  // Une partie payée ne se rejoue pas d'un geste : on revient aux modes, où l'on paie à nouveau.
  const again = () => { if (!locked) return void start(); player.current?.cut(); enter('menu') }

  useEffect(() => {
    if (!data || !score) return
    const p = createPlayer(score.pitched, data, [], [], [], accompaniment(data, sheets?.filter(s => s !== data)))
    p.setMix(prefs)
    player.current = p
    setReady(false)
    p.load().then(() => setReady(true), () => setError(true))
    return () => { p.release(); player.current = null }
  }, [data, score])

  useEffect(() => { player.current?.setMix(prefs) }, [prefs])

  /** Un Parfait en avance attend l'heure de sa note pour tomber sur la musique ; tout autre toucher sonne aussitôt. */
  const sound = (tap: Tap, onBeat = false) => {
    const p = player.current
    if (!p) return
    for (const n of tap.notes) {
      if (p instanceof NotePlayer) void p.hit(n.pitch, n.velocity, Math.min(2, Math.max(0.2, tap.d || n.d)), onBeat ? n.t : undefined)
      else void p.hit(n.pitch, n.velocity, onBeat ? n.t : undefined)
    }
  }

  const show = (marksOf: Uint8Array, next: Partial<Hud>, grade: Hud['grade']) => {
    const changed: number[] = []
    for (let i = 0; i < marksOf.length; i++) {
      if (marksOf[i] === sent.current[i]) continue
      sent.current[i] = marksOf[i]
      changed.push(i, marksOf[i])
    }
    // Seules les tuiles qui changent passent au fil de l'interface, pas toute la liste à chaque toucher.
    if (changed.length) marks.modify(all => {
      'worklet'
      for (let k = 0; k < changed.length; k += 2) all[changed[k]] = changed[k + 1]
      return all
    }, true)
    setHud(h => ({ ...h, ...next, grade: grade ?? h.grade, seq: grade ? h.seq + 1 : h.seq }))
  }

  /** Départ en cours (appel à l'API, réveil du son) : un second appui relancerait la partie par-dessus la première. */
  const opening = useRef(false)
  const play = async (from: number) => {
    const p = player.current
    if (!p || !opts.current || opening.current) return
    opening.current = true
    try {
      await p.play({ ...opts.current, from })
    } finally {
      opening.current = false
    }
    setClock(clockOf(p))
    enter('play')
  }

  const start = async (paid?: Pay) => {
    const p = player.current
    if (!p || !score || !taps.length || opening.current) return
    if (locked && !paid) {
      if (isHard(level) && whole && !user) void signIn()
      else router.push('/pro?why=game')
      return
    }
    runToken.current = null
    if (user) {
      opening.current = true
      try {
        runToken.current = await startRun(song, level, paid)
      } catch (e) {
        if (e instanceof ApiError && e.status === 403) {
          if (e.message === 'hard_trial_used') setTrial(level, false)
          else if (e.message === 'not_enough_points' || e.message === 'no_ad_run') void refreshProgress()
          else router.push('/pro?why=game')
          return
        }
        // L'essai Difficile gratuit n'existe que compté par l'API.
        if (paid || (isHard(level) && !subscribed)) return
      } finally {
        opening.current = false
      }
      if (paid === 'points') void refreshProgress()
      else if (isHard(level) && !subscribed) setTrial(level, false)
    }
    p.cut()
    track('game_start', { song: songKey(song.kind, song.id), detail: level })
    startedAt.current = Date.now()
    fingers.current.clear()
    setResult(null)
    setHud({ score: 0, combo: 0, grade: null, seq: 0 })
    setProgress(0)
    setCall(null)
    cheer.value = -99
    struck.value = -99
    pressAt.current = new Array(LANE_COUNT).fill(-99)
    presses.value = pressAt.current
    if (speedrun) {
      const s = new Speedrun(taps)
      run.current = { s, startMs: null }
      game.current = null
      cursor.value = 0
      setClock({ wallMs: startedAt.current, song: 0, rate: 1 })
      setElapsed(0)
      resetMarks(s.marks)
      enter('play')
      return
    }
    run.current = null
    const auto = autoPart(score, taps)
    if (p instanceof NotePlayer) p.update(auto.notes, [])
    else p.update(auto.hits, [])
    const g = new GameScore(taps, level)
    game.current = g
    resetMarks(g.marks)
    const from = Math.min(0, taps[0].t - SPAN[level] - 0.6) - (prefs.gameScreen === 'landscape' && !wide ? TURN_S : 0)
    opts.current = { from, loopStart: from, to: end, rate: 1, muted: [], metronome: false, loop: false }
    void play(from)
  }

  const pause = useCallback(() => {
    const p = player.current
    if (!p || phaseRef.current !== 'play' || run.current) return
    p.cut()
    setClock(clockOf(p))
    enter('paused')
  }, [])

  const resume = () => {
    const p = player.current
    if (p) void play(Math.max(opts.current?.from ?? 0, p.songTime() - 1))
  }

  const finish = useCallback(async () => {
    if (phaseRef.current !== 'play') return
    enter('end')
    endedAt.current = Date.now()
    const r = run.current
    const g = game.current
    let out: Result
    if (r) {
      const time = r.s.timeMs(r.startMs === null ? 0 : Date.now() - r.startMs)
      const stars = r.s.penalties === 0 ? 3 : r.s.penalties <= 2 ? 2 : r.s.penalties <= 5 ? 1 : 0
      out = { level, score: time, stars, accuracy: 0, perfect: 0, good: 0, miss: 0, bestCombo: 0, mistakes: r.s.penalties, dead: false, newBest: false }
    } else if (g) {
      const p = player.current
      p?.cut()
      if (p) setClock(clockOf(p))
      if (!g.dead) g.expire(Infinity)
      out = { level, score: g.score, stars: g.stars(), accuracy: g.accuracy(), perfect: g.perfect, good: g.good, miss: g.miss,
        bestCombo: g.bestCombo, mistakes: 0, dead: g.dead, newBest: false }
    } else return
    track('game_end', { song: songKey(song.kind, song.id), detail: level, value: out.score })
    if (user && startedAt.current && song.kind === 'sheet') recordPractice({ seconds: Math.round((Date.now() - startedAt.current) / 1000), tempo: 100, fullPass: false }, Number(id))
    startedAt.current = 0
    out.newBest = out.score > 0 && await saveBest(bestKey, level, out.score, out.stars)
    const token = runToken.current
    runToken.current = null
    if (user && token && data?.full && out.score > 0) submitScore(song, level, out.score, out.stars, token).then(b => { setBoard(b); loadChallenges() }, () => {})
    setResult(out)
    void loadBests().then(setBests)
  }, [song, bestKey, level, user, data])

  useEffect(() => {
    if (phase !== 'play') return
    let ticks = 0
    const timer = setInterval(() => {
      if (phaseRef.current !== 'play') return
      const r = run.current
      if (r) {
        if (r.startMs !== null) setElapsed(r.s.timeMs(Date.now() - r.startMs))
        return
      }
      const p = player.current
      const g = game.current
      if (!p || !g) return
      const now = tileTime(p.songTime(), latency.current)
      if (++ticks % RESYNC_TICKS === 0) setClock(clockOf(p))
      setProgress(Math.round(Math.min(1, Math.max(0, now / end)) * 100) / 100)
      setCall(callAt(calls, now))
      const out = g.expire(now)
      if (out.length) show(g.marks, { score: g.score, combo: g.combo }, out[out.length - 1].grade)
      if (g.dead || now >= end || !p.playing) void finish()
    }, TICK_MS)
    return () => clearInterval(timer)
  }, [phase, end, finish, calls])

  useEffect(() => {
    const sub = AppState.addEventListener('change', s => { if (s !== 'active') pause() })
    return () => sub.remove()
  }, [pause])

  const laneCount = lanesOf(level)
  /** `x` : depuis le bord de l'écran. Sur Android, `locationX` d'un doigt reposé pendant qu'un autre tient vaut celui du doigt qui tient. */
  const laneAt = (x: number) => Math.min(laneCount - 1, Math.max(0, Math.floor(((x - stage.x) / stage.w) * laneCount)))

  const touchSpeedrun = (r: Run, lane: number) => {
    r.startMs ??= Date.now()
    const time = (Date.now() - startedAt.current) / 1000
    press(lane, sliding ? time : r.s.index)
    const tap = taps[r.s.index]
    if (r.s.touch(lane)) {
      sound(tap)
      struck.value = time
      if (r.s.index % CHEER_EVERY === 0) cheer.value = time
      cursor.value = withTiming(r.s.index * step, { duration: 90 })
      show(r.s.marks, {}, null)
      setProgress(r.s.index / taps.length)
      if (r.s.done) void finish()
    } else show(r.s.marks, {}, 'penalty')
  }

  const touchStart = (e: GestureResponderEvent) => {
    if (phaseRef.current !== 'play' || !stage.w) return
    const r = run.current
    const lag = touchLag(e.nativeEvent.timestamp, performance.now())
    if (e.nativeEvent.touches.length <= 1) fingers.current.clear()
    for (const point of e.nativeEvent.changedTouches) {
      const lane = laneAt(point.pageX)
      if (r) { touchSpeedrun(r, lane); continue }
      const p = player.current
      const g = game.current
      if (!p || !g) return
      const now = tileTime(p.songTime(), latency.current) - lag
      const finger = Number(point.identifier)
      // Un doigt déjà posé ne frappe pas une seconde fois quand un autre se pose.
      if (fingers.current.has(finger)) continue
      fingers.current.set(finger, lane)
      press(lane, now)
      const j = g.touch(lane, now)
      if (j) sound(taps[j.index], j.grade === 'perfect')
      if (j && g.combo % CHEER_EVERY === 0) cheer.value = now
      show(g.marks, { score: g.score, combo: g.combo }, j?.grade ?? null)
      if (g.dead) void finish()
    }
  }

  const touchEnd = (e: GestureResponderEvent) => {
    const g = game.current
    const p = player.current
    const lag = touchLag(e.nativeEvent.timestamp, performance.now())
    for (const point of e.nativeEvent.changedTouches) {
      const lane = fingers.current.get(Number(point.identifier))
      fingers.current.delete(Number(point.identifier))
      if (lane === undefined || !g || !p || phaseRef.current !== 'play') continue
      const j = g.release(lane, tileTime(p.songTime(), latency.current) - lag)
      if (j) show(g.marks, { score: g.score, combo: g.combo }, j.grade)
      if (g.dead) void finish()
    }
  }

  if (error) return <SafeAreaView style={styles.screen}><BackButton /><Text style={styles.sub}>{t('common.songError')}</Text></SafeAreaView>
  if (!data) return <SafeAreaView style={styles.screen}><BackButton /><ActivityIndicator color={colors.accent} /></SafeAreaView>

  const playable = ready && taps.length > 0 && (!sliding || !!art)
  const mode = MODE[level]
  const modeName = t(`game.level.${level}`)
  const note = locked ? t(!isHard(level) || !whole ? 'game.locked' : user ? 'game.trialUsed' : 'game.trialSignIn')
    : isHard(level) && !subscribed ? t('game.trial') : null
  const openBoard = () => router.push({ pathname: '/game/board/[id]', params: { ...songParams(song), level, title: data.title } })
  const me = board?.me?.rank ? board.me : null
  const leader = board?.top[0]

  const backdrop = prefs.backdrop !== 'off' && <SongBackdrop seed={Number(id) || 0} background={data.background}
    image={data.image ?? (source === 'community' ? null : coverUri(Number(id)))} />

  if (phase === 'menu') return (
    <SafeAreaView style={styles.screen}>
      {backdrop}
      <View style={styles.top}>
        <BackButton />
        <View style={{ flex: 1 }} />
        <Pressable accessibilityRole="button" accessibilityLabel={t('game.help')} accessibilityState={{ expanded: help }}
          onPress={() => setHelp(h => !h)} hitSlop={8} style={styles.round}>
          <Icon name="help" size={20} color={colors.mute} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.menu}>
        <View style={styles.hero}>
          <Text style={styles.kicker}>{t('game.title')}</Text>
          <Text style={styles.h1} accessibilityRole="header">{data.title}</Text>
          <Text style={styles.meta}>
            {[data.composer, isInstrument(data.instrument) ? t(INSTRUMENTS[data.instrument].label) : null, formatTime(data.full_duration ?? data.duration)].filter(Boolean).join(' · ')}
          </Text>
          {help && <Text style={styles.help}>{t(sliding ? 'slide.help' : 'game.intro')}</Text>}
        </View>
        {sheets && sheets.length > 1 && (
          <TrackPills instruments={sheets.map(s => s.instrument)} current={trackIdx} onPick={setTrackIdx} />
        )}
        <GameSwitch level={level} onPick={setLevel} />
        <ScreenSwitch />
        <View style={{ gap: 8 }} accessibilityRole="radiogroup">
          {(sliding ? SLIDES : TILES).map((l, i) => {
            const on = l === level
            const m = MODE[l]
            const best = bests[`${bestKey}:${l}`]
            return (
              <Pressable key={l} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setLevel(l)}
                style={({ pressed }) => [styles.mode, on && { backgroundColor: colors.raised, borderColor: m.color }, pressed && { opacity: 0.8 }]}>
                <View style={[styles.modeIcon, { backgroundColor: `${m.color}${on ? '33' : '1A'}` }]}>
                  <Icon name={m.icon} size={20} color={m.color} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={styles.modeName}>
                    <Text style={styles.modeTitle}>{t(`game.level.${TILES[i]}`)}</Text>
                    {closed(l) && <Icon name="lock" size={14} color={colors.pro} />}
                  </View>
                  <Text style={styles.modeAbout}>{t(`game.about.${l}`)}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.small}>{t('game.bestShort')}</Text>
                  <Text style={styles.modeBest}>{best ? formatScore(l, best.score) : '—'}</Text>
                </View>
              </Pressable>
            )
          })}
        </View>
        {note && <Text style={styles.note}>{note}</Text>}
        {canPay && wallet && (
          <View style={{ gap: 6 }}>
            <Button label={t('game.payPoints', { n: wallet.costs.run })} kind="chip" disabled={!ready || wallet.points < wallet.costs.run}
              onPress={() => void start('points')} />
            <Text style={styles.sub}>{t('game.payPointsHave', { n: wallet.points })}</Text>
            <AdOffer reward={{ kind: 'run' }} label={t('ads.run')} onGranted={() => void start('ad')}
              granted={() => getAdState().then(s => (s.runs > 0 ? true : null))} />
          </View>
        )}
        {challenges.filter(c => !c.beaten && challengeSong(c).kind === song.kind && challengeSong(c).id === song.id).slice(0, 3).map(c => (
          <Pressable key={c.id} accessibilityRole="button" onPress={() => setLevel(c.level)} style={styles.rankCard}>
            <Icon name="bolt" size={18} color={colors.accent} />
            <Text style={[styles.sub, { flex: 1 }]}>{t('challenge.incoming', { handle: c.from, score: formatScore(c.level, c.score), mode: t(`game.level.${c.level}`) })}</Text>
          </Pressable>
        ))}
        <Pressable accessibilityRole="link" onPress={() => router.push('/settings/latency')} hitSlop={8}>
          <Text style={styles.sub}>{prefs.latencyMs === null ? t('latency.gameHint') : t('latency.gameValue', { ms: prefs.latencyMs })}</Text>
        </Pressable>
        <View style={styles.rankCard}>
          <View style={styles.rankBadge}><Text style={styles.rankNum}>{me?.rank ?? '—'}</Text></View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.rankTitle}>{me ? t('game.rankIn', { mode: modeName }) : t('game.noRank', { mode: modeName })}</Text>
            {leader && <Text style={styles.sub} numberOfLines={1}>{t('game.leader', { handle: leader.handle ?? '', score: formatScore(level, leader.score) })}</Text>}
          </View>
          <Pressable accessibilityRole="link" onPress={openBoard} hitSlop={8} style={styles.seeAll}>
            <Text style={styles.link}>{t('game.seeAll')}</Text>
          </Pressable>
        </View>
        <BoardHints board={board} signedIn={!!user} full={data.full} />
      </ScrollView>
      <Pressable accessibilityRole="button" onPress={() => void start()} disabled={!playable}
        style={({ pressed }) => [styles.primary, !playable && { opacity: 0.4 }, pressed && { opacity: 0.8 }]}>
        <Icon name={locked ? 'lock' : 'play'} size={18} color={colors.bg} />
        <Text style={styles.primaryText}>{locked ? t('game.unlock') : t('game.play', { mode: modeName })}</Text>
      </Pressable>
    </SafeAreaView>
  )

  if (phase === 'end') {
    const r = result
    const rm = r ? MODE[r.level] : mode
    const total = r ? r.perfect + r.good + r.miss : 0
    return (
      <SafeAreaView style={styles.screen} onStartShouldSetResponderCapture={() => Date.now() - endedAt.current < END_GUARD_MS}>
        {backdrop}
        <View style={styles.top}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('game.close')} onPress={() => enter('menu')} hitSlop={8} style={styles.round}>
            <Icon name="close" size={18} />
          </Pressable>
          <Text style={styles.endTitle} numberOfLines={1}>{data.title}</Text>
          <View style={{ width: 44 }} />
        </View>
        {!r ? <ActivityIndicator color={colors.accent} /> : (
          <ScrollView contentContainerStyle={[styles.endBody, wide && { flexDirection: 'row' }]}>
            <View style={[styles.endColumn, wide && { flex: 1 }]}>
              <View style={styles.hero}>
                <View style={[styles.badge, { backgroundColor: `${rm.color}26` }]}>
                  <Icon name={rm.icon} size={13} color={rm.color} />
                  <Text style={[styles.badgeText, { color: rm.color }]}>{t(`game.level.${r.level}`)}</Text>
                </View>
                {r.dead && <Text style={[styles.status, { color: colors.danger }]}>{t('game.over')}</Text>}
                <View style={styles.stars} accessible accessibilityLabel={t('game.stars', { n: r.stars })}>
                  {[0, 1, 2].map(i => <Icon key={i} name="starFill" size={30} color={i < r.stars ? colors.pro : colors.border} />)}
                </View>
                <Text style={styles.big} accessibilityLiveRegion="polite">{formatScore(r.level, r.score)}</Text>
                <Text style={styles.status}>
                  {[r.newBest ? t('game.newBest') : null, me ? t('game.rankOf', { rank: me.rank ?? 0, total: board?.total ?? 0 }) : null].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <View style={styles.statsCard}>
                {isSpeedrun(r.level) ? (
                  <View style={styles.statsRow}>
                    <Stat label={t('game.mistakes')} value={String(r.mistakes)} />
                    <Stat label={t('game.penaltyTotal')} value={`+${r.mistakes} s`} />
                  </View>
                ) : (
                  <>
                    <View style={styles.statsRow}>
                      <Stat label={t('game.accuracy')} value={`${Math.round(r.accuracy * 100)} %`} />
                      <Stat label={t('game.bestCombo')} value={String(r.bestCombo)} />
                    </View>
                    {total > 0 && (
                      <View style={styles.bar} accessible
                        accessibilityLabel={`${r.perfect} ${t('game.perfect')}, ${r.good} ${t('game.good')}, ${r.miss} ${t('game.miss')}`}>
                        <View style={{ flex: r.perfect, backgroundColor: colors.free }} />
                        <View style={{ flex: r.good, backgroundColor: colors.accent }} />
                        <View style={{ flex: r.miss, backgroundColor: colors.danger }} />
                      </View>
                    )}
                    <View style={styles.counts} importantForAccessibility="no-hide-descendants">
                      <Text style={styles.count}><Text style={{ color: colors.free, fontWeight: '800' }}>{r.perfect}</Text> {t('game.perfect')}</Text>
                      <Text style={styles.count}><Text style={{ color: colors.accent, fontWeight: '800' }}>{r.good}</Text> {t('game.good')}</Text>
                      <Text style={styles.count}><Text style={{ color: colors.danger, fontWeight: '800' }}>{r.miss}</Text> {t('game.miss')}</Text>
                    </View>
                  </>
                )}
              </View>
            </View>
            <View style={[styles.endColumn, wide && { flex: 1 }]}>
              <View style={styles.sectionHead}>
                <Text style={styles.label}>{`${t('game.board')} · ${t(`game.level.${r.level}`)}`}</Text>
                <Pressable accessibilityRole="link" onPress={openBoard} hitSlop={8} style={styles.seeAll}>
                  <Text style={styles.link}>{t('game.seeAll')}</Text>
                </Pressable>
              </View>
              <BoardShort board={board} level={r.level} />
              <BoardHints board={board} signedIn={!!user} full={data.full} />
              {r.score > 0 && (
                <Button label={t('score.share')} kind="ghost" icon={<Icon name="share" size={16} color={colors.accent} />}
                  onPress={() => {
                    const url = songUrl(SITE_URL, data.piece_slug)
                    const score = formatScore(r.level, r.score)
                    const mode = t(`game.level.${r.level}`)
                    track('share', { song: songKey(song.kind, song.id), detail: r.level })
                    shareScore({ title: data.title, mode, score, stars: r.stars, url, call: t('score.call'),
                      rank: me?.rank ? t('game.rankOf', { rank: me.rank, total: board?.total ?? 0 }) : null },
                    t('score.message', { score, title: data.title, mode, url })).catch(() => {})
                  }} />
              )}
              {!!user && data.full && r.score > 0 && !song.track && (
                <Button label={t('challenge.button')} kind="ghost" icon={<Icon name="bolt" size={16} color={colors.accent} />}
                  onPress={() => router.push({ pathname: '/game/challenge', params: { ...songParams(song), level: r.level, title: data.title } })} />
              )}
            </View>
          </ScrollView>
        )}
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" onPress={() => enter('menu')} style={({ pressed }) => [styles.secondary, pressed && { opacity: 0.8 }]}>
            <Text style={styles.secondaryText}>{t('game.modes')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={again} disabled={!ready}
            style={({ pressed }) => [styles.primary, { flex: 2 }, !ready && { opacity: 0.4 }, pressed && { opacity: 0.8 }]}>
            <Icon name={locked ? 'lock' : 'retry'} size={18} color={colors.bg} />
            <Text style={styles.primaryText}>{t(locked ? 'game.unlock' : 'game.again')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    )
  }

  const mult = multiplier(hud.combo)
  const lanes = laneAlpha(prefs.backdrop)
  const bar = (
    <>
      <View style={[styles.track, sliding && { backgroundColor: 'rgba(10, 12, 40, 0.45)' }]} accessibilityRole="progressbar" accessibilityLabel={t('game.progress')}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
        <View style={{ width: `${progress * 100}%`, height: 4, borderRadius: 2, backgroundColor: mode.color }} />
      </View>
      <View style={styles.trackLabels}>
        <Text style={[styles.small, sliding && styles.onDecor]}>{speedrun ? `${Math.round(progress * taps.length)}/${taps.length}` : formatTime(progress * end)}</Text>
        <Text style={[styles.small, sliding && styles.onDecor]}>{modeName}</Text>
        <Text style={[styles.small, sliding && styles.onDecor]}>{speedrun ? '' : formatTime(end)}</Text>
      </View>
    </>
  )
  const hudView = (
    <View style={styles.hud} pointerEvents="box-none">
      <View style={[styles.top, wide && !sliding && styles.hudWide]}>
        {speedrun ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('game.close')} onPress={() => enter('menu')} hitSlop={8} style={styles.round}>
            <Icon name="close" size={18} />
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel={t('game.pause')} onPress={pause} hitSlop={8} style={styles.round}>
            <Icon name="pause" size={18} />
          </Pressable>
        )}
        <Text style={[styles.hudScore, wide && styles.hudScoreWide, sliding && styles.onDecor]} accessibilityLabel={t(speedrun ? 'game.time' : 'game.score')}>
          {speedrun ? formatScore(level, elapsed) : hud.score.toLocaleString()}
        </Text>
        {wide && <View style={{ flex: 1, gap: 6 }}>{bar}</View>}
        <View style={[styles.round, !sliding && { backgroundColor: `${mode.color}22` }]} accessible
          accessibilityLabel={speedrun ? t('game.progress') : t('game.multiplier', { n: mult })}>
          <Text style={[styles.mult, { color: mode.color }]}>{speedrun ? taps.length - Math.round(progress * taps.length) : `×${mult}`}</Text>
        </View>
      </View>
      {!wide && bar}
    </View>
  )
  // La clé suit la scène quand elle change de rang, et l'oblige à se mesurer en arrivant du menu.
  const stageView = (
    <View key="stage" style={sliding ? StyleSheet.absoluteFill : wide ? [styles.stageWide, { left: insets.left, right: insets.right }] : [styles.stage, lanes < 1 && { backgroundColor: 'transparent' }]} onTouchStart={touchStart} onTouchEnd={touchEnd} onTouchCancel={touchEnd}
      onLayout={e => setStage({ x: e.nativeEvent.layout.x, w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {stage.w > 0 && sliding && art && (
        <SlideStage taps={shown} marks={marks} presses={presses} clock={clock} cheer={cheer} at={speedrun ? cursor : undefined} struck={struck} count={laneCount as LaneCount} width={stage.w} height={stage.h} art={art} />
      )}
      {stage.w > 0 && !sliding && (
        <GameStage taps={shown} marks={marks} presses={presses} clock={clock} at={speedrun ? cursor : undefined} span={SPAN[level]}
          width={stage.w} height={stage.h} alpha={lanes} />
      )}
      {phase === 'play' && !sliding && (
        <View style={[styles.feedback, { top: hitLine(stage.w, stage.h) * 0.22 }]} pointerEvents="none">
          {hud.grade && <Text key={hud.seq} style={[styles.grade, { color: GRADE_COLOR[hud.grade] }]}>{t(`game.${hud.grade}`)}</Text>}
          {hud.combo >= 5 && <Text style={styles.combo}>{t('game.combo', { n: hud.combo })}</Text>}
        </View>
      )}
      {phase === 'paused' && (
        <View style={styles.paused}>
          <Text style={styles.h1}>{t('game.pause')}</Text>
          <Pressable accessibilityRole="button" onPress={resume} style={({ pressed }) => [styles.primary, styles.pausedButton, pressed && { opacity: 0.8 }]}>
            <Icon name="play" size={18} color={colors.bg} />
            <Text style={styles.primaryText}>{t('game.resume')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={again} style={({ pressed }) => [styles.secondary, styles.pausedButton, pressed && { opacity: 0.8 }]}>
            <Text style={styles.secondaryText}>{t('game.restart')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => { player.current?.cut(); enter('menu') }} hitSlop={8} style={styles.seeAll}>
            <Text style={styles.link}>{t('game.modes')}</Text>
          </Pressable>
        </View>
      )}
    </View>
  )
  if (sliding) return (
    <SafeAreaView style={[styles.screen, { backgroundColor: decor.fog }]}>
      <StatusBar hidden={wide} />
      {stageView}
      {hudView}
      {phase === 'play' && (
        <SlideHud combo={hud.combo} call={call} wide={wide}
          grade={hud.grade ? { text: t(`game.${hud.grade}`), color: GRADE_COLOR[hud.grade], seq: hud.seq } : null} />
      )}
    </SafeAreaView>
  )
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.highway }]}>
      <StatusBar hidden={wide} />
      {backdrop}
      {/* En paysage, les tuiles occupent toute la hauteur et passent sous le score. */}
      {wide && stageView}
      {hudView}
      {!wide && stageView}
    </SafeAreaView>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.sub}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  sub: { color: colors.mute, fontSize: 13, lineHeight: 18 },
  small: { color: '#8592AD', fontSize: 12, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', fontVariant: ['tabular-nums'] },
  label: { color: colors.mute, fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  link: { color: colors.accent, fontSize: 14, fontWeight: '700' },
  seeAll: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  menu: { gap: 16, paddingBottom: 12 },
  hero: { alignItems: 'center', gap: 6, paddingTop: 4 },
  kicker: { color: colors.accent, fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  h1: { color: colors.strong, fontSize: 30, lineHeight: 33, fontFamily: fonts.title, letterSpacing: -0.6, textAlign: 'center' },
  meta: { color: colors.mute, fontSize: 14, textAlign: 'center' },
  help: { color: colors.text, fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 4 },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18,
    backgroundColor: '#121829', borderWidth: 1.5, borderColor: colors.line },
  modeIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  modeName: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  modeTitle: { color: colors.strong, fontSize: 16, fontWeight: '700' },
  modeAbout: { color: colors.mute, fontSize: 13, lineHeight: 17, marginTop: 2 },
  modeBest: { color: colors.text, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  note: { color: colors.pro, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  rankCard: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.card },
  rankBadge: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  rankNum: { color: colors.accent, fontSize: 15, fontFamily: fonts.title, fontVariant: ['tabular-nums'] },
  rankTitle: { color: colors.text, fontSize: 14, fontWeight: '600' },
  primary: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', minHeight: 56, borderRadius: 28, backgroundColor: colors.primary, paddingHorizontal: 16 },
  primaryText: { color: colors.bg, fontSize: 17, fontWeight: '700' },
  secondary: { flex: 1, minHeight: 56, borderRadius: 28, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: colors.text, fontSize: 16, fontWeight: '700' },
  endTitle: { flex: 1, color: colors.mute, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  endBody: { gap: 14, paddingBottom: 12 },
  endColumn: { gap: 14 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5, paddingHorizontal: 12, borderRadius: 999 },
  badgeText: { fontSize: 13, fontWeight: '700' },
  stars: { flexDirection: 'row', gap: 10, marginTop: 4 },
  big: { color: colors.strong, fontSize: 56, lineHeight: 60, fontFamily: fonts.title, letterSpacing: -1.5, fontVariant: ['tabular-nums'] },
  status: { color: colors.free, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  statsCard: { backgroundColor: colors.card, borderRadius: 18, padding: 14, gap: 12 },
  statsRow: { flexDirection: 'row' },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { color: colors.strong, fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
  bar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2 },
  counts: { flexDirection: 'row', justifyContent: 'space-between' },
  count: { color: colors.mute, fontSize: 13, fontVariant: ['tabular-nums'] },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  actions: { flexDirection: 'row', gap: 10 },
  hud: { gap: 10 },
  hudScore: { flex: 1, color: colors.strong, fontSize: 30, lineHeight: 34, fontFamily: fonts.title, textAlign: 'center', fontVariant: ['tabular-nums'], letterSpacing: -0.5 },
  hudWide: { borderRadius: 26, padding: 4, backgroundColor: 'rgba(13, 18, 32, 0.82)' },
  hudScoreWide: { flex: 0, minWidth: 110 },
  onDecor: { color: '#FFF8EE', textShadowColor: 'rgba(10, 12, 40, 0.7)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 5 },
  mult: { fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  track: { height: 4, borderRadius: 2, backgroundColor: colors.line },
  trackLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  stage: { flex: 1, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, backgroundColor: colors.highway },
  stageWide: { position: 'absolute', top: 0, bottom: 0 },
  feedback: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 4 },
  grade: { fontSize: 28, fontFamily: fonts.title, letterSpacing: 0.5 },
  combo: { color: colors.text, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  pausedButton: { flex: 0, width: '100%', maxWidth: 420 },
  paused: { position: 'absolute', inset: 0, backgroundColor: 'rgba(7, 11, 20, 0.88)', padding: 24, gap: 14, alignItems: 'center', justifyContent: 'center' },
})
