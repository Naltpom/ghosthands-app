import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, AppState, Image, StyleSheet, View } from 'react-native'
import { useSharedValue } from 'react-native-reanimated'
import type { Decor } from '../game/slide/decors'
import { isInstrument, isPitched, partsFor, PITCHED } from '../instruments'
import type { Clock } from '../instruments/common/useSongNow'
import { createPlayer, type Player } from '../instruments/players'
import { PitchedStage } from '../instruments/Stage'
import { canPlayAll } from '../lib/access'
import { fetchNotes } from '../lib/catalog'
import { beatsPerBar, beatTimes, buildHits, LIMBS, sectionsOf, type SheetNotes } from '../lib/practice'
import { panelStyleOf } from '../lib/prefs'
import { useSession } from '../lib/session'
import { usePrefs } from '../lib/usePrefs'
import { previewStart, windowEnd } from '../listen/logic'
import { postNotes } from '../listen/sources'
import { RideStage } from '../ride/RideStage'
import { useRideArt } from '../ride/useRideArt'
import { getPost } from '../social/api'
import { Highway } from '../ui/Highway'
import { colors } from '../ui/theme'
import { CARD_SECONDS } from './logic'
import type { FeedCard } from './types'

interface Props {
  card: FeedCard
  active: boolean
  paused: boolean
  width: number
  height: number
  /** Décor de la vue parcours ; null = la vue du lecteur de l'instrument. */
  decor: Decor | null
  onClock: (clock: Clock, from: number, to: number) => void
  onLoop: () => void
}

const LOOP_CHECK_MS = 250

/** Les mains fantômes qui jouent la carte : la vue parcours dans son décor, ou la vue du lecteur de l'instrument, et son
 * son tant que la carte est à l'écran. Les cartes voisines chargent leurs notes et restent immobiles ; le décor (une
 * trentaine de Mo décodé) n'est chargé que pour la carte à l'écran, les voisines montrent sa miniature. */
export function FeedStage({ card, active, paused, width, height, decor, onClock, onLoop }: Props) {
  const { entitlement } = useSession()
  const prefs = usePrefs()
  const playAll = canPlayAll(entitlement)
  const [data, setData] = useState<SheetNotes | null>(null)
  const [ready, setReady] = useState(false)
  const player = useRef<Player | null>(null)
  const hold = useSharedValue(-1)
  const [clock, setClock] = useState<Clock>({ wallMs: Date.now(), song: 0, rate: 0 })
  const report = useRef(onClock)
  report.current = onClock
  const looped = useRef(onLoop)
  looped.current = onLoop

  useEffect(() => {
    let live = true
    const load = card.kind === 'sheet' ? fetchNotes(card.id, playAll) : getPost(card.id).then(postNotes)
    load.then(d => { if (live) setData(d) }, () => {})
    return () => { live = false }
  }, [card.kind, card.id, playAll])

  const key = data && isInstrument(data.instrument) ? data.instrument : 'batterie'
  const rideArt = useRideArt(key, active && data ? decor : null)
  const pitched = isPitched(key) ? key : null
  const notes = useMemo(() => (data && pitched ? PITCHED[pitched].notes(data.notes) : []), [data, pitched])
  const hits = useMemo(() => (data && !pitched ? buildHits(data.notes) : []), [data, pitched])
  const beats = useMemo(() => (data ? beatTimes(data) : []), [data])
  const parts = useMemo(() => (pitched ? partsFor(PITCHED[pitched], notes).modes[0].parts : LIMBS), [pitched, notes])
  const range = useMemo(() => {
    if (!data) return { from: 0, to: 0 }
    const from = previewStart(sectionsOf(data), data.duration, CARD_SECONDS)
    return { from, to: windowEnd(from, data.duration, CARD_SECONDS) }
  }, [data])

  const show = (c: Clock) => {
    setClock(c)
    report.current(c, range.from, range.to)
  }

  useEffect(() => {
    if (!data) return
    show({ wallMs: Date.now(), song: range.from, rate: 0 })
    if (!active) return
    const p = createPlayer(pitched, data, notes, hits, beats)
    p.setMix(prefs)
    player.current = p
    setReady(false)
    p.load().then(() => setReady(true), () => {})
    return () => { p.release(); player.current = null; setReady(false) }
  }, [active, data, pitched, notes, hits, beats])

  useEffect(() => {
    const p = player.current
    if (!p || !ready) return
    let starting = false
    const playFrom = async (from: number) => {
      starting = true
      try {
        await p.play({ from, loopStart: range.from, to: range.to, rate: 1, muted: [], metronome: false, loop: false })
        show(p.clock())
      } finally { starting = false }
    }
    if (paused) {
      p.stop()
      show(p.clock())
      return
    }
    void playFrom(p.songTime() > range.from && p.songTime() < range.to - 0.1 ? p.songTime() : range.from)
    const watch = setInterval(() => {
      if (p.playing || starting) return
      looped.current()
      void playFrom(range.from)
    }, LOOP_CHECK_MS)
    const sub = AppState.addEventListener('change', s => { if (s !== 'active') { p.stop(); show(p.clock()) } })
    return () => { clearInterval(watch); sub.remove(); p.stop() }
  }, [ready, paused, range.from, range.to])

  if (!data || width <= 0) return <View style={styles.wait}><ActivityIndicator color={colors.accent} /></View>
  if (decor) {
    return rideArt
      ? <RideStage instrument={key} art={rideArt} notes={notes} hits={hits} duration={data.duration} beats={beats}
          beatsPerBar={beatsPerBar(data.time_signature)} clock={clock} hold={hold} active={parts as string[]} viewRate={1}
          width={width} height={height} bare />
      : <Image source={decor.thumb} style={{ width, height }} resizeMode="cover" blurRadius={4} fadeDuration={0} accessibilityIgnoresInvertColors />
  }
  const look = panelStyleOf(prefs, key)
  return pitched
    ? <PitchedStage instrument={pitched} data={data} notes={notes} beats={beats} beatsPerBar={beatsPerBar(data.time_signature)}
        clock={clock} hold={hold} active={parts as string[]} viewRate={1} width={width} height={height} look={look} />
    : <Highway hits={hits} beats={beats} beatsPerBar={beatsPerBar(data.time_signature)} clock={clock} hold={hold}
        active={LIMBS} viewRate={1} width={width} height={height} look={look} />
}

const styles = StyleSheet.create({
  wait: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
