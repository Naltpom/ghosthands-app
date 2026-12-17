import { useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, AppState, Pressable, ScrollView, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native'
import { useSharedValue } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import { getBoard, submitScore, type Board } from '../../game/api'
import { loadBests, saveBest } from '../../game/bests'
import { autoPart, gameEvents, scoreOf } from '../../game/events'
import { HIT_SHARE } from '../../game/draw'
import { GameStage } from '../../game/GameStage'
import { Leaderboard } from '../../game/Leaderboard'
import { buildTaps, GameScore, LANE_COUNT, LEVELS, type Bests, type Grade, type Level } from '../../game/model'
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
interface Hud { score: number; combo: number; grade: Grade | null; seq: number }
interface Result { score: number; stars: number; accuracy: number; perfect: number; good: number; miss: number; bestCombo: number; newBest: boolean }

const SPAN: Record<Level, number> = { easy: 1.7, normal: 1.35, hard: 1.05 }
const TICK_MS = 40
const GRADE_COLOR: Record<Grade, string> = { perfect: colors.strong, good: colors.accent, miss: colors.danger }

export default function Game() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { entitlement, user } = useSession()
  const playAll = canPlayAll(entitlement)
  const { t } = useT()
  const [data, setData] = useState<SheetNotes | null>(null)
  const [error, setError] = useState(false)
  const [ready, setReady] = useState(false)
  const [level, setLevel] = useState<Level>('normal')
  const [phase, setPhase] = useState<Phase>('menu')
  const [bests, setBests] = useState<Bests>({})
  const [clock, setClock] = useState<Clock>({ wallMs: Date.now(), song: 0, rate: 0 })
  const [hud, setHud] = useState<Hud>({ score: 0, combo: 0, grade: null, seq: 0 })
  const [result, setResult] = useState<Result | null>(null)
  const [stage, setStage] = useState({ w: 0, h: 0 })
  const [board, setBoard] = useState<Board | null>(null)
  const player = useRef<Player | null>(null)
  const game = useRef<GameScore | null>(null)
  const opts = useRef<PlayOptions | null>(null)
  const phaseRef = useRef(phase)
  const enter = (next: Phase) => { phaseRef.current = next; setPhase(next) }
  const marks = useSharedValue<number[]>([])
  const presses = useSharedValue<number[]>(new Array(LANE_COUNT).fill(-99))

  useEffect(() => {
    fetchNotes(Number(id), playAll).then(setData, () => setError(true))
    void loadBests().then(setBests)
  }, [id, playAll])

  useEffect(() => {
    setBoard(null)
    getBoard(Number(id), level).then(setBoard, () => {})
  }, [id, level, user])

  const score = useMemo(() => (data ? scoreOf(data) : null), [data])
  const taps = useMemo(() => (score ? buildTaps(gameEvents(score), level) : []), [score, level])
  useEffect(() => { marks.value = new Array(taps.length).fill(0) }, [taps, marks])
  const end = data ? Math.min(data.duration, (taps[taps.length - 1]?.t ?? 0) + 1.5) : 0

  useEffect(() => {
    if (!data || !score) return
    const p = createPlayer(score.pitched, data, [], [], [])
    player.current = p
    setReady(false)
    p.load().then(() => setReady(true), () => setError(true))
    return () => { p.release(); player.current = null }
  }, [data, score])

  const show = (g: GameScore, grade: Grade | null) => {
    marks.value = Array.from(g.marks)
    setHud(h => ({ score: g.score, combo: g.combo, grade: grade ?? h.grade, seq: grade ? h.seq + 1 : h.seq }))
  }

  const run = async (from: number) => {
    const p = player.current
    if (!p || !opts.current) return
    await p.play({ ...opts.current, from })
    setClock(p.clock())
    enter('play')
  }

  const start = () => {
    const p = player.current
    if (!p || !score || !taps.length) return
    const auto = autoPart(score, taps)
    if (p instanceof NotePlayer) p.update(auto.notes, [])
    else p.update(auto.hits, [])
    const g = new GameScore(taps)
    game.current = g
    setResult(null)
    setHud({ score: 0, combo: 0, grade: null, seq: 0 })
    marks.value = Array.from(g.marks)
    const from = Math.min(0, taps[0].t - SPAN[level] - 0.6)
    opts.current = { from, loopStart: from, to: end, rate: 1, muted: [], metronome: false, loop: false }
    void run(from)
  }

  const pause = useCallback(() => {
    const p = player.current
    if (!p || phaseRef.current !== 'play') return
    p.stop()
    setClock(p.clock())
    enter('paused')
  }, [])

  const resume = () => {
    const p = player.current
    if (p) void run(Math.max(opts.current?.from ?? 0, p.songTime() - 1))
  }

  const finish = useCallback(async () => {
    const p = player.current
    const g = game.current
    if (!p || !g || phaseRef.current !== 'play') return
    enter('end')
    p.stop()
    g.expire(Infinity)
    setClock(p.clock())
    const stars = g.stars()
    const newBest = g.score > 0 && await saveBest(Number(id), level, g.score, stars)
    if (user && data?.full && g.score > 0) submitScore(Number(id), level, g.score, stars).then(setBoard, () => {})
    setResult({ score: g.score, stars, accuracy: g.accuracy(), perfect: g.perfect, good: g.good, miss: g.miss, bestCombo: g.bestCombo, newBest })
    void loadBests().then(setBests)
  }, [id, level, user, data])

  useEffect(() => {
    if (phase !== 'play') return
    const timer = setInterval(() => {
      const p = player.current
      const g = game.current
      if (!p || !g || phaseRef.current !== 'play') return
      const now = p.songTime()
      const missed = g.expire(now)
      if (missed.length) show(g, 'miss')
      if (now >= end || !p.playing) void finish()
    }, TICK_MS)
    return () => clearInterval(timer)
  }, [phase, end, finish])

  useEffect(() => {
    const sub = AppState.addEventListener('change', s => { if (s !== 'active') pause() })
    return () => sub.remove()
  }, [pause])

  const touch = (e: GestureResponderEvent) => {
    const p = player.current
    const g = game.current
    if (phaseRef.current !== 'play' || !p || !g || !stage.w) return
    const now = p.songTime()
    for (const touchPoint of e.nativeEvent.changedTouches) {
      const lane = Math.min(LANE_COUNT - 1, Math.max(0, Math.floor((touchPoint.locationX / stage.w) * LANE_COUNT)))
      presses.value = presses.value.map((v, i) => (i === lane ? now : v))
      const j = g.touch(lane, now)
      if (j) {
        for (const n of taps[j.index].notes) {
          if (p instanceof NotePlayer) void p.hit(n.pitch, n.velocity, Math.min(2, Math.max(0.2, n.d)))
          else void p.hit(n.pitch, n.velocity)
        }
      }
      show(g, j?.grade ?? null)
    }
  }

  if (error) return <SafeAreaView style={styles.screen}><BackButton /><Text style={styles.sub}>{t('common.songError')}</Text></SafeAreaView>
  if (!data) return <SafeAreaView style={styles.screen}><BackButton /><ActivityIndicator color={colors.accent} /></SafeAreaView>

  const best = bests[`${data.id}:${level}`]
  const levelPicker = (
    <View style={{ gap: 10 }}>
      <Text style={styles.label}>{t('game.level')}</Text>
      <View style={styles.row}>
        {LEVELS.map(l => <Button key={l} label={t(`game.level.${l}`)} kind={level === l ? 'chipOn' : 'chip'} onPress={() => setLevel(l)} style={{ flex: 1 }} />)}
      </View>
      <Text style={styles.sub}>{best ? t('game.best', { score: best.score.toLocaleString() }) : ' '}</Text>
    </View>
  )

  const boardView = <Leaderboard board={board} signedIn={!!user} full={data.full} />

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        {phase === 'play' ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('game.pause')} onPress={pause} hitSlop={8} style={styles.round}>
            <Icon name="pause" size={20} />
          </Pressable>
        ) : <BackButton />}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">{data.title}</Text>
          <Text style={styles.sub} numberOfLines={1}>{t('game.title')}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.label}>{t('game.score')}</Text>
          <Text style={styles.score} accessibilityLiveRegion="polite">{hud.score.toLocaleString()}</Text>
        </View>
      </View>
      <View style={styles.stage} onTouchStart={touch} onLayout={e => setStage({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {stage.w > 0 && <GameStage taps={taps} marks={marks} presses={presses} clock={clock} span={SPAN[level]} width={stage.w} height={stage.h} />}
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
            <Button label={t('game.start')} onPress={start} disabled={!ready || !taps.length} />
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
                <Text style={styles.stars} accessibilityLabel={t('game.stars', { n: result.stars })}>
                  {[0, 1, 2].map(i => (i < result.stars ? '★' : '☆')).join(' ')}
                </Text>
                <Text style={styles.big}>{result.score.toLocaleString()}</Text>
                {result.newBest && <Text style={styles.newBest}>{t('game.newBest')}</Text>}
                <View style={styles.stats}>
                  <Stat label={t('game.accuracy')} value={`${Math.round(result.accuracy * 100)} %`} />
                  <Stat label={t('game.bestCombo')} value={String(result.bestCombo)} />
                  <Stat label={t('game.perfect')} value={String(result.perfect)} />
                  <Stat label={t('game.good')} value={String(result.good)} />
                  <Stat label={t('game.miss')} value={String(result.miss)} />
                </View>
                {levelPicker}
                <Button label={t('game.again')} onPress={start} disabled={!ready} />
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
  row: { flexDirection: 'row', gap: 8 },
  stars: { color: colors.pro, fontSize: 34, textAlign: 'center', letterSpacing: 4 },
  big: { color: colors.strong, fontSize: 44, fontFamily: fonts.title, textAlign: 'center', fontVariant: ['tabular-nums'] },
  newBest: { color: colors.free, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12, columnGap: 8 },
  stat: { flexGrow: 1, flexBasis: '30%', alignItems: 'center' },
  statValue: { color: colors.strong, fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
})
