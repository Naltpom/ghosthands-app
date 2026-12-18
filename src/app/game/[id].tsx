import { router, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, AppState, Pressable, ScrollView, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native'
import { useSharedValue, withTiming } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import { getBoard, submitScore, type Board } from '../../game/api'
import { hardTrialLeft, loadBests, saveBest, spendHardTrial } from '../../game/bests'
import { HIT_SHARE } from '../../game/draw'
import { autoPart, gameEvents, scoreOf } from '../../game/events'
import { GameStage } from '../../game/GameStage'
import { formatScore, Leaderboard } from '../../game/Leaderboard'
import { buildTaps, GameScore, LANE_COUNT, LEVELS, Speedrun, type Bests, type Grade, type Level, type Tap } from '../../game/model'
import type { Clock } from '../../instruments/common/useSongNow'
import { NotePlayer } from '../../instruments/common/player'
import { createPlayer, type Player } from '../../instruments/players'
import { canPlayAll } from '../../lib/access'
import { fetchNotes } from '../../lib/catalog'
import type { PlayOptions } from '../../lib/drums'
import type { SheetNotes } from '../../lib/practice'
import { useSession } from '../../lib/session'
import { useT } from '../../lib/usePrefs'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { colors, fonts } from '../../ui/theme'

type Phase = 'menu' | 'play' | 'paused' | 'end'
interface Hud { score: number; combo: number; grade: Grade | 'penalty' | null; seq: number }
interface Result { score: number; stars: number; accuracy: number; perfect: number; good: number; miss: number; bestCombo: number; mistakes: number; dead: boolean; newBest: boolean }
interface Run { s: Speedrun; startMs: number | null }

const SPAN: Record<Level, number> = { easy: 1.7, normal: 1.35, hard: 1.05, deathmatch: 1.05, speedrun: 5 }
const TICK_MS = 40
const GRADE_COLOR: Record<Grade | 'penalty', string> = {
  perfect: colors.strong, good: colors.accent, hold: colors.free, miss: colors.danger, broken: colors.danger, penalty: colors.danger,
}
const SUBSCRIBERS: Level[] = ['deathmatch', 'speedrun']

export default function Game() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { entitlement, user } = useSession()
  const subscribed = canPlayAll(entitlement)
  const { t } = useT()
  const [data, setData] = useState<SheetNotes | null>(null)
  const [error, setError] = useState(false)
  const [ready, setReady] = useState(false)
  const [level, setLevel] = useState<Level>('normal')
  const [phase, setPhase] = useState<Phase>('menu')
  const [bests, setBests] = useState<Bests>({})
  const [trial, setTrial] = useState(true)
  const [clock, setClock] = useState<Clock>({ wallMs: Date.now(), song: 0, rate: 0 })
  const [hud, setHud] = useState<Hud>({ score: 0, combo: 0, grade: null, seq: 0 })
  const [elapsed, setElapsed] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const [stage, setStage] = useState({ w: 0, h: 0 })
  const [board, setBoard] = useState<Board | null>(null)
  const player = useRef<Player | null>(null)
  const game = useRef<GameScore | null>(null)
  const run = useRef<Run | null>(null)
  const opts = useRef<PlayOptions | null>(null)
  const fingers = useRef(new Map<number, number>())
  const phaseRef = useRef(phase)
  const enter = (next: Phase) => { phaseRef.current = next; setPhase(next) }
  const marks = useSharedValue<number[]>([])
  const presses = useSharedValue<number[]>(new Array(LANE_COUNT).fill(-99))
  const cursor = useSharedValue(0)
  const speedrun = level === 'speedrun'

  useEffect(() => {
    fetchNotes(Number(id), subscribed).then(setData, () => setError(true))
    void loadBests().then(setBests)
    void hardTrialLeft().then(setTrial)
  }, [id, subscribed])

  useEffect(() => {
    setBoard(null)
    getBoard(Number(id), level).then(setBoard, () => {})
  }, [id, level, user])

  const score = useMemo(() => (data ? scoreOf(data) : null), [data])
  const taps = useMemo(() => (score ? buildTaps(gameEvents(score), level) : []), [score, level])
  const shown = useMemo((): Tap[] => (speedrun ? taps.map((tap, i) => ({ ...tap, t: i })) : taps), [taps, speedrun])
  useEffect(() => { marks.value = new Array(taps.length).fill(0) }, [taps, marks])
  const end = data ? Math.min(data.duration, taps.reduce((m, tap) => Math.max(m, tap.t + tap.d), 0) + 1.5) : 0
  const closed = (l: Level) => !subscribed && (SUBSCRIBERS.includes(l) || (l === 'hard' && !trial))
  const locked = closed(level)

  useEffect(() => {
    if (!data || !score) return
    const p = createPlayer(score.pitched, data, [], [], [], data.sound)
    player.current = p
    setReady(false)
    p.load().then(() => setReady(true), () => setError(true))
    return () => { p.release(); player.current = null }
  }, [data, score])

  const sound = (tap: Tap) => {
    const p = player.current
    if (!p) return
    for (const n of tap.notes) {
      if (p instanceof NotePlayer) void p.hit(n.pitch, n.velocity, Math.min(2, Math.max(0.2, tap.d || n.d)))
      else void p.hit(n.pitch, n.velocity)
    }
  }

  const show = (marksOf: Uint8Array, next: Partial<Hud>, grade: Hud['grade']) => {
    marks.value = Array.from(marksOf)
    setHud(h => ({ ...h, ...next, grade: grade ?? h.grade, seq: grade ? h.seq + 1 : h.seq }))
  }

  const play = async (from: number) => {
    const p = player.current
    if (!p || !opts.current) return
    await p.play({ ...opts.current, from })
    setClock(p.clock())
    enter('play')
  }

  const start = () => {
    const p = player.current
    if (!p || !score || !taps.length) return
    if (locked) { router.push('/pro?why=game'); return }
    if (level === 'hard' && !subscribed) { void spendHardTrial(); setTrial(false) }
    fingers.current.clear()
    setResult(null)
    setHud({ score: 0, combo: 0, grade: null, seq: 0 })
    if (speedrun) {
      const s = new Speedrun(taps)
      run.current = { s, startMs: null }
      game.current = null
      cursor.value = 0
      setElapsed(0)
      marks.value = Array.from(s.marks)
      enter('play')
      return
    }
    run.current = null
    const auto = autoPart(score, taps)
    if (p instanceof NotePlayer) p.update(auto.notes, [])
    else p.update(auto.hits, [])
    const g = new GameScore(taps, level)
    game.current = g
    marks.value = Array.from(g.marks)
    const from = Math.min(0, taps[0].t - SPAN[level] - 0.6)
    opts.current = { from, loopStart: from, to: end, rate: 1, muted: [], metronome: false, loop: false }
    void play(from)
  }

  const pause = useCallback(() => {
    const p = player.current
    if (!p || phaseRef.current !== 'play' || run.current) return
    p.stop()
    setClock(p.clock())
    enter('paused')
  }, [])

  const resume = () => {
    const p = player.current
    if (p) void play(Math.max(opts.current?.from ?? 0, p.songTime() - 1))
  }

  const finish = useCallback(async () => {
    if (phaseRef.current !== 'play') return
    enter('end')
    const r = run.current
    const g = game.current
    let out: Result
    if (r) {
      const time = r.s.timeMs(r.startMs === null ? 0 : Date.now() - r.startMs)
      const stars = r.s.penalties === 0 ? 3 : r.s.penalties <= 2 ? 2 : r.s.penalties <= 5 ? 1 : 0
      out = { score: time, stars, accuracy: 0, perfect: 0, good: 0, miss: 0, bestCombo: 0, mistakes: r.s.penalties, dead: false, newBest: false }
    } else if (g) {
      const p = player.current
      p?.stop()
      if (p) setClock(p.clock())
      if (!g.dead) g.expire(Infinity)
      out = { score: g.score, stars: g.stars(), accuracy: g.accuracy(), perfect: g.perfect, good: g.good, miss: g.miss,
        bestCombo: g.bestCombo, mistakes: 0, dead: g.dead, newBest: false }
    } else return
    out.newBest = out.score > 0 && await saveBest(Number(id), level, out.score, out.stars)
    if (user && data?.full && out.score > 0) submitScore(Number(id), level, out.score, out.stars).then(setBoard, () => {})
    setResult(out)
    void loadBests().then(setBests)
  }, [id, level, user, data])

  useEffect(() => {
    if (phase !== 'play') return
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
      const now = p.songTime()
      const out = g.expire(now)
      if (out.length) show(g.marks, { score: g.score, combo: g.combo }, out[out.length - 1].grade)
      if (g.dead || now >= end || !p.playing) void finish()
    }, TICK_MS)
    return () => clearInterval(timer)
  }, [phase, end, finish])

  useEffect(() => {
    const sub = AppState.addEventListener('change', s => { if (s !== 'active') pause() })
    return () => sub.remove()
  }, [pause])

  const laneAt = (x: number) => Math.min(LANE_COUNT - 1, Math.max(0, Math.floor((x / stage.w) * LANE_COUNT)))

  const touchSpeedrun = (r: Run, lane: number) => {
    r.startMs ??= Date.now()
    presses.value = presses.value.map((v, i) => (i === lane ? cursor.value : v))
    const tap = taps[r.s.index]
    if (r.s.touch(lane)) {
      sound(tap)
      cursor.value = withTiming(r.s.index, { duration: 90 })
      show(r.s.marks, {}, null)
      if (r.s.done) void finish()
    } else show(r.s.marks, {}, 'penalty')
  }

  const touchStart = (e: GestureResponderEvent) => {
    if (phaseRef.current !== 'play' || !stage.w) return
    const r = run.current
    for (const point of e.nativeEvent.changedTouches) {
      const lane = laneAt(point.locationX)
      if (r) { touchSpeedrun(r, lane); continue }
      const p = player.current
      const g = game.current
      if (!p || !g) return
      const now = p.songTime()
      fingers.current.set(Number(point.identifier), lane)
      presses.value = presses.value.map((v, i) => (i === lane ? now : v))
      const j = g.touch(lane, now)
      if (j) sound(taps[j.index])
      show(g.marks, { score: g.score, combo: g.combo }, j?.grade ?? null)
      if (g.dead) void finish()
    }
  }

  const touchEnd = (e: GestureResponderEvent) => {
    const g = game.current
    const p = player.current
    for (const point of e.nativeEvent.changedTouches) {
      const lane = fingers.current.get(Number(point.identifier))
      fingers.current.delete(Number(point.identifier))
      if (lane === undefined || !g || !p || phaseRef.current !== 'play') continue
      const j = g.release(lane, p.songTime())
      if (j) show(g.marks, { score: g.score, combo: g.combo }, j.grade)
      if (g.dead) void finish()
    }
  }

  if (error) return <SafeAreaView style={styles.screen}><BackButton /><Text style={styles.sub}>{t('common.songError')}</Text></SafeAreaView>
  if (!data) return <SafeAreaView style={styles.screen}><BackButton /><ActivityIndicator color={colors.accent} /></SafeAreaView>

  const best = bests[`${data.id}:${level}`]
  const note = locked ? t(level === 'hard' ? 'game.trialUsed' : 'game.locked') : level === 'hard' && !subscribed ? t('game.trial') : null
  const levelPicker = (
    <View style={{ gap: 10 }}>
      <Text style={styles.label}>{t('game.level')}</Text>
      <View style={styles.wrap}>
        {LEVELS.map(l => (
          <Button key={l} label={t(`game.level.${l}`)} kind={level === l ? 'chipOn' : 'chip'} onPress={() => setLevel(l)}
            icon={closed(l) ? <Icon name="lock" size={14} color={level === l ? colors.bg : colors.mute} /> : undefined} />
        ))}
      </View>
      <Text style={styles.body}>{t(`game.about.${level}`)}</Text>
      {note && <Text style={styles.sub}>{note}</Text>}
      {best && <Text style={styles.sub}>{t('game.best', { score: formatScore(level, best.score) })}</Text>}
    </View>
  )
  const boardView = <Leaderboard board={board} level={level} signedIn={!!user} full={data.full} />

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        {phase === 'play' && !speedrun ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('game.pause')} onPress={pause} hitSlop={8} style={styles.round}>
            <Icon name="pause" size={20} />
          </Pressable>
        ) : <BackButton />}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">{data.title}</Text>
          <Text style={styles.sub} numberOfLines={1}>{`${t('game.title')} · ${t(`game.level.${level}`)}`}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.label}>{t(speedrun ? 'game.time' : 'game.score')}</Text>
          <Text style={styles.score} accessibilityLiveRegion="polite">{speedrun ? formatScore(level, elapsed) : hud.score.toLocaleString()}</Text>
        </View>
      </View>
      <View style={styles.stage} onTouchStart={touchStart} onTouchEnd={touchEnd} onTouchCancel={touchEnd}
        onLayout={e => setStage({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {stage.w > 0 && (
          <GameStage taps={shown} marks={marks} presses={presses} clock={clock} at={speedrun ? cursor : undefined} span={SPAN[level]}
            width={stage.w} height={stage.h} />
        )}
        {phase === 'play' && (
          <View style={[styles.feedback, { top: stage.h * HIT_SHARE - 120 }]} pointerEvents="none">
            {hud.grade && <Text key={hud.seq} style={[styles.grade, { color: GRADE_COLOR[hud.grade] }]}>{t(`game.${hud.grade}`)}</Text>}
            {hud.combo >= 5 && <Text style={styles.combo}>{t('game.combo', { n: hud.combo })}</Text>}
          </View>
        )}
        {phase === 'menu' && (
          <ScrollView style={styles.panel} contentContainerStyle={styles.panelBody}>
            <Text style={styles.h1}>{t('game.title')}</Text>
            <Text style={styles.body}>{t('game.intro')}</Text>
            {levelPicker}
            <Button label={t(locked ? 'game.unlock' : 'game.start')} onPress={start} disabled={!ready || !taps.length} />
            {boardView}
          </ScrollView>
        )}
        {phase === 'paused' && (
          <View style={[styles.panel, styles.panelBody]}>
            <Text style={styles.h1}>{t('game.pause')}</Text>
            <Button label={t('game.resume')} onPress={resume} />
            <Button label={t('game.restart')} kind="ghost" onPress={start} />
          </View>
        )}
        {phase === 'end' && (
          <ScrollView style={styles.panel} contentContainerStyle={styles.panelBody}>
            {!result ? <ActivityIndicator color={colors.accent} /> : (
              <>
                {result.dead && <Text style={[styles.newBest, { color: colors.danger }]}>{t('game.over')}</Text>}
                <Text style={styles.stars} accessibilityLabel={t('game.stars', { n: result.stars })}>
                  {[0, 1, 2].map(i => (i < result.stars ? '★' : '☆')).join(' ')}
                </Text>
                <Text style={styles.big}>{formatScore(level, result.score)}</Text>
                {result.newBest && <Text style={styles.newBest}>{t('game.newBest')}</Text>}
                <View style={styles.stats}>
                  {speedrun ? <Stat label={t('game.mistakes')} value={String(result.mistakes)} /> : (
                    <>
                      <Stat label={t('game.accuracy')} value={`${Math.round(result.accuracy * 100)} %`} />
                      <Stat label={t('game.bestCombo')} value={String(result.bestCombo)} />
                      <Stat label={t('game.perfect')} value={String(result.perfect)} />
                      <Stat label={t('game.good')} value={String(result.good)} />
                      <Stat label={t('game.miss')} value={String(result.miss)} />
                    </>
                  )}
                </View>
                {levelPicker}
                <Button label={t(locked ? 'game.unlock' : 'game.again')} onPress={start} disabled={!ready} />
                {boardView}
              </>
            )}
          </ScrollView>
        )}
      </View>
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
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, gap: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.strong, fontSize: 17, fontWeight: '700' },
  sub: { color: colors.mute, fontSize: 13 },
  label: { color: colors.mute, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  score: { color: colors.strong, fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] },
  stage: { flex: 1, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, backgroundColor: colors.highway },
  feedback: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 4 },
  grade: { fontSize: 26, fontFamily: fonts.title, letterSpacing: 0.5 },
  combo: { color: colors.text, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0, top: 0, backgroundColor: 'rgba(7, 11, 20, 0.86)' },
  panelBody: { flexGrow: 1, padding: 20, gap: 18, justifyContent: 'center' },
  h1: { color: colors.strong, fontSize: 28, lineHeight: 31, fontFamily: fonts.title, letterSpacing: -0.5 },
  body: { color: colors.text, fontSize: 15, lineHeight: 21 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stars: { color: colors.pro, fontSize: 34, textAlign: 'center', letterSpacing: 4 },
  big: { color: colors.strong, fontSize: 44, fontFamily: fonts.title, textAlign: 'center', fontVariant: ['tabular-nums'] },
  newBest: { color: colors.free, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12, columnGap: 8 },
  stat: { flexGrow: 1, flexBasis: '30%', alignItems: 'center' },
  statValue: { color: colors.strong, fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
})
