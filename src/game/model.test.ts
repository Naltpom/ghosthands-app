import { test } from 'node:test'
import assert from 'node:assert/strict'
import { autoPart, gameEvents, scoreOf } from './events.ts'
import type { NoteRow } from '../lib/practice.ts'
import { buildTaps, drumLane, drumWeight, GameScore, multiplier, nextLane, parseBests, starsFor, type GameEvent } from './model.ts'

const note = (t: number, pitch: number, weight = 80): GameEvent => ({ t, pitch, velocity: 80, d: 0.2, weight, src: 0 })

test('a chord is one tile; tiles closer than the level gap keep the strongest', () => {
  const events = [note(0, 60), note(0.005, 64), note(0.1, 67, 120), note(0.5, 65), note(0.6, 62, 10)]
  const hard = buildTaps(events, 'hard')
  assert.deepEqual(hard.map(t => t.t), [0.1, 0.5])
  assert.deepEqual(buildTaps(events, 'easy').map(t => t.t), [0.1, 0.6])
  assert.equal(buildTaps(events.slice(0, 2), 'hard')[0].notes.length, 2)
  const normal = buildTaps([note(0, 60), note(0.1, 62, 120), note(0.4, 64)], 'normal')
  assert.deepEqual(normal.map(t => t.t), [0.1, 0.4])
})

test('lanes follow the melody contour and bounce off the edges', () => {
  const taps = buildTaps([note(0, 60), note(1, 62), note(2, 69), note(3, 72), note(4, 72), note(5, 50)], 'normal')
  assert.deepEqual(taps.map(t => t.lane), [1, 2, 3, 2, 2, 0])
  assert.equal(nextLane(0, -3), 1)
  assert.equal(nextLane(3, 2), 2)
})

test('drums keep their family lane and prefer snare over hi-hat', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 6, 7, 8].map(drumLane), [0, 3, 3, 1, 2, 2, 3, 0])
  const hat = { ...note(0, 42), lane: drumLane(1), weight: drumWeight(1, 90) }
  const snare = { ...note(0.1, 38), lane: drumLane(3), weight: drumWeight(3, 60) }
  const taps = buildTaps([hat, snare], 'easy')
  assert.deepEqual(taps.map(t => [t.t, t.lane]), [[0.1, 1]])
})

test('touches are graded, combos multiply points, passed tiles are missed', () => {
  const taps = buildTaps([note(1, 60), note(2, 62), note(3, 64)], 'normal')
  const game = new GameScore(taps)
  assert.equal(game.touch(taps[0].lane, 1.03)?.grade, 'perfect')
  assert.equal(game.touch(0, 1.5), null)
  assert.equal(game.combo, 0)
  assert.equal(game.touch(taps[1].lane, 2.12)?.grade, 'good')
  assert.deepEqual(game.expire(3.2).map(j => [j.index, j.grade]), [[2, 'miss']])
  assert.deepEqual([game.perfect, game.good, game.miss, game.score, game.bestCombo], [1, 1, 1, 160, 1])
  assert.ok(game.done)
  assert.deepEqual([...game.marks], [1, 2, 3])
  assert.equal(game.stars(), 0)
})

test('multiplier, stars, saved bests', () => {
  assert.deepEqual([0, 9, 10, 25, 99].map(multiplier), [1, 1, 2, 3, 4])
  assert.deepEqual([0.5, 0.6, 0.85, 0.97].map(starsFor), [0, 1, 2, 3])
  assert.deepEqual(parseBests('{"12:hard":{"score":900,"stars":2},"x":{"score":1,"stars":1},"3:easy":{"score":"a"}}'), { '12:hard': { score: 900, stars: 2 } })
  assert.deepEqual(parseBests('nope'), {})
})

test('sheet notes become events; what is not on a tile is left to the app', () => {
  const data = { id: 1, title: 'x', composer: null, instrument: 'batterie', duration: 4, bpm: 120, full: true,
    notes: [[0, 0.1, 42, 90, 1, 1, 'charleston', 'RH'], [0.1, 0.1, 38, 70, 0, 1, 'caisse_claire', 'LH'], [1, 0.1, 36, 90, 1, 1, 'grosse_caisse', 'RF']] as NoteRow[] }
  const score = scoreOf(data)
  const taps = buildTaps(gameEvents(score), 'easy')
  assert.deepEqual(taps.map(t => [t.t, t.lane]), [[0.1, 1], [1, 0]])
  assert.deepEqual(autoPart(score, taps).hits.map(h => h.pitch), [42])
  const piano = scoreOf({ ...data, instrument: 'piano', notes: [[0, 1, 60, 80, 1, 1], [0, 1, 48, 80, 0, 0]] })
  assert.deepEqual(gameEvents(piano).map(e => e.pitch), [60])
})
