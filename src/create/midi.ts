import { parseMidi } from 'midi-file'
import { cellOf, MAX_BARS, MAX_BPM, MIN_BPM, type Cell, type Draft } from '../lib/compose.ts'
import { PITCHED, type InstrumentKey } from '../instruments/index.ts'

const MAX_NOTES = 8000
const DRUM_CHANNEL = 9
/** Notes General MIDI des percussions -> piste de la grille (ordre de LANES) ; les autres percussions sont ignorées. */
const DRUM_LANES: Record<number, number> = {
  44: 0, 42: 1, 46: 1, 49: 2, 52: 2, 55: 2, 57: 2, 37: 3, 38: 3, 39: 3, 40: 3, 48: 4, 50: 4, 45: 5, 47: 5,
  41: 6, 43: 6, 51: 7, 53: 7, 59: 7, 35: 8, 36: 8,
}

/** Note lue, en noires depuis le début. */
export interface MidiNote { start: number; length: number; pitch: number; velocity: number }

/** Une voix du fichier : une piste et un canal (un fichier de type 0 met tous les canaux dans une seule piste). */
export interface MidiVoice {
  id: number
  name: string
  program: number
  drums: boolean
  notes: MidiNote[]
}

export interface MidiSong { voices: MidiVoice[]; bpm: number; beats: number; beatType: number }

/** Choix de l'utilisateur : voix jouées par la main droite (ou la mélodie) et par la main gauche (ou la basse). */
export interface MidiChoice { instrument: InstrumentKey; right: number[]; left: number[] }

export function readMidi(bytes: ArrayLike<number>): MidiSong {
  const data = parseMidi(bytes)
  const ppq = data.header.ticksPerBeat || 480
  let bpm = 0
  let beats = 0
  let beatType = 4
  const voices = new Map<number, MidiVoice>()
  data.tracks.forEach((events, track) => {
    let tick = 0
    let name = ''
    const programs = new Map<number, number>()
    const open = new Map<string, { tick: number; velocity: number }[]>()
    for (const e of events) {
      tick += e.deltaTime
      if (e.type === 'trackName' && !name) name = e.text.trim()
      else if (e.type === 'setTempo' && !bpm) bpm = 60_000_000 / e.microsecondsPerBeat
      else if (e.type === 'timeSignature' && !beats) { beats = e.numerator; beatType = e.denominator }
      else if (e.type === 'programChange') programs.set(e.channel, e.programNumber)
      else if (e.type === 'noteOn' && e.velocity > 0) {
        const k = `${e.channel}:${e.noteNumber}`
        open.set(k, [...(open.get(k) ?? []), { tick, velocity: e.velocity }])
      } else if (e.type === 'noteOff' || e.type === 'noteOn') {
        const k = `${e.channel}:${e.noteNumber}`
        const started = open.get(k)?.shift()
        if (!started) continue
        const key = track * 16 + e.channel
        let voice = voices.get(key)
        if (!voice) {
          voice = { id: voices.size, name, program: programs.get(e.channel) ?? 0, drums: e.channel === DRUM_CHANNEL, notes: [] }
          voices.set(key, voice)
        }
        voice.notes.push({ start: started.tick / ppq, length: (tick - started.tick) / ppq, pitch: e.noteNumber, velocity: started.velocity })
      }
    }
  })
  const list = [...voices.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v)
  list.forEach((v, i) => { v.id = i; v.notes.sort((a, b) => a.start - b.start || a.pitch - b.pitch) })
  return { voices: list, bpm: Math.round(bpm || 120), beats: beats || 4, beatType }
}

/** Instrument de l'app le plus proche du son General MIDI de la voix. */
export function instrumentOf(voice: MidiVoice): InstrumentKey {
  if (voice.drums) return 'batterie'
  if (voice.program >= 24 && voice.program < 32) return 'guitare'
  if ((voice.program >= 40 && voice.program < 46) || (voice.program >= 48 && voice.program < 52)) return 'violon'
  return 'piano'
}

const average = (v: MidiVoice) => v.notes.reduce((s, n) => s + n.pitch, 0) / v.notes.length
const LEFT_NAME = /\b(left|lh|gauche|mg|bass|basse)\b/i

/** Proposition de départ : la voix la plus fournie, et au piano deux voix seulement = une par main (d'après leur nom,
 * sinon la plus aiguë à droite). */
export function suggest(song: MidiSong): MidiChoice | null {
  const melodic = song.voices.filter(v => !v.drums)
  const main = [...(melodic.length ? melodic : song.voices)].sort((a, b) => b.notes.length - a.notes.length)[0]
  if (!main) return null
  const instrument = instrumentOf(main)
  if (instrument === 'piano' && melodic.length === 2) {
    const named = melodic.filter(v => LEFT_NAME.test(v.name))
    const [high, low] = named.length === 1 ? melodic.filter(v => v !== named[0]).concat(named)
      : [...melodic].sort((a, b) => average(b) - average(a))
    return { instrument, right: [high.id], left: [low.id] }
  }
  return { instrument, right: [main.id], left: [] }
}

/** Doubles croches (4 pas par noire) ou triolets (3), selon la grille où tombent le mieux les débuts de notes. */
function stepsPerBeat(onsets: number[]): 3 | 4 {
  const error = (spb: number) => onsets.reduce((s, o) => s + Math.abs(o * spb - Math.round(o * spb)), 0)
  return onsets.length && error(3) < error(4) * 0.5 ? 3 : 4
}

function inRange(pitch: number, [lo, hi]: [number, number]): number {
  while (pitch < lo) pitch += 12
  while (pitch > hi) pitch -= 12
  return pitch
}

/**
 * Voix choisies -> composition : mesure et premier tempo du fichier, mesures vides du début retirées, notes ramenées
 * par octaves dans la tessiture, durée gardée ; main imposée seulement quand elle diffère de la note de partage.
 */
export function midiDraft(song: MidiSong, choice: MidiChoice, title: string): Draft {
  const byId = new Map(song.voices.map(v => [v.id, v]))
  const pick = (ids: number[], hand: number) => ids.flatMap(id => (byId.get(id)?.notes ?? []).map(n => ({ ...n, hand })))
  const twoHands = choice.left.length > 0 && choice.instrument !== 'violon' && choice.instrument !== 'batterie'
  const notes = [...pick(choice.right, twoHands ? 2 : 0), ...pick(choice.left, twoHands ? 1 : 0)]
  const spb = stepsPerBeat(notes.map(n => n.start))
  const beatsPerBar = Math.min(7, Math.max(2, Math.round((song.beats * 4) / song.beatType)))
  const perBar = beatsPerBar * spb
  const first = Math.min(...notes.map(n => Math.round(n.start * spb)))
  const shift = Number.isFinite(first) ? Math.floor(first / perBar) * perBar : 0
  const model = choice.instrument === 'batterie' ? null : PITCHED[choice.instrument]
  const cells = new Map<string, Cell>()
  for (const n of notes) {
    const step = Math.round(n.start * spb) - shift
    if (step >= MAX_BARS * perBar) continue
    const velocity = Math.min(127, Math.max(1, n.velocity))
    if (!model) {
      const lane = DRUM_LANES[n.pitch]
      if (lane !== undefined) cells.set(`${step}:${lane}`, cellOf(step, lane, velocity))
      continue
    }
    const pitch = inRange(n.pitch, model.range)
    const hand = n.hand && (n.hand === 2) !== (pitch >= model.split) ? n.hand : 0
    cells.set(`${step}:${pitch}`, cellOf(step, pitch, velocity, hand, Math.max(1, Math.round(n.length * spb))))
  }
  const sorted = [...cells.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, MAX_NOTES)
  const end = sorted.reduce((m, c) => Math.max(m, c[0] + 1), 1)
  return {
    instrument: choice.instrument, title, bpm: Math.min(MAX_BPM, Math.max(MIN_BPM, song.bpm)), beats_per_bar: beatsPerBar,
    steps_per_beat: spb, bars: Math.min(MAX_BARS, Math.max(1, Math.ceil(end / perBar))), notes: sorted,
  }
}
