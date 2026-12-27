import { test } from 'node:test'
import assert from 'node:assert/strict'
import { autoPart, gameEvents, scoreOf } from './events.ts'
import type { NoteRow } from '../lib/practice.ts'
import { buildTaps, drumLane, drumWeight, GameScore, multiplier, nextLane, parseBests, Speedrun, starsFor, type GameEvent } from './model.ts'

const note = (t: number, pitch: number, weight = 80): GameEvent => ({ t, pitch, velocity: 80, d: 0.2, weight, src: 0 })

test('a chord is one tile; tiles closer than the level gap keep the strongest', () => {
  const events = [note(0, 60), note(0.005, 64), note(0.1, 67, 120), note(0.5, 65), note(0.6, 62, 10)]
  const hard = buildTaps(events, 'hard')
  assert.deepEqual(hard.map(t => t.t), [0.1, 0.5])
  assert.deepEqual(buildTaps(events, 'easy').map(t => t.t), [0.1, 0.6])
  assert.equal(buildTaps(events.slice(0, 2), 'normal')[0].notes.length, 2)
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
  const game = new GameScore(taps, 'normal')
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
  assert.deepEqual(parseBests('{"4:speedrun":{"score":9000,"stars":0}}'), { '4:speedrun': { score: 9000, stars: 0 } })
  assert.deepEqual(parseBests('{"12:hard":{"score":900,"stars":2},"x":{"score":1,"stars":1},"3:easy":{"score":"a"}}'), { '12:hard': { score: 900, stars: 2 } })
  assert.deepEqual(parseBests('{"post-7:normal":{"score":50,"stars":1}}'), { 'post-7:normal': { score: 50, stars: 1 } })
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

const long = (t: number, pitch: number, d: number): GameEvent => ({ ...note(t, pitch), d })

test('long notes become holds; released early they break, held to the end they score', () => {
  const taps = buildTaps([long(0, 60, 1.2), note(2, 62)], 'normal')
  assert.deepEqual(taps.map(t => t.d), [1.2, 0])
  assert.deepEqual(buildTaps([long(0, 60, 1.2), note(0.9, 62)], 'normal').map(t => t.d), [0.78, 0])
  const game = new GameScore(taps, 'normal')
  game.touch(taps[0].lane, 0)
  assert.equal(game.release(taps[0].lane, 0.5)?.grade, 'broken')
  assert.deepEqual([game.combo, game.marks[0]], [0, 4])
  const again = new GameScore(taps, 'normal')
  again.touch(taps[0].lane, 0.01)
  assert.deepEqual(again.expire(1.25).map(j => j.grade), ['hold'])
  assert.equal(again.score, 150)
})

test('hard: two fingers at most, one on each half of the screen', () => {
  const chord = buildTaps([note(0, 72), note(0, 60), note(0, 64)], 'hard')
  assert.equal(chord.length, 2)
  assert.notEqual(chord[0].lane < 2, chord[1].lane < 2)
  assert.deepEqual(chord.map(t => t.notes.length).sort(), [1, 2])
  const over = buildTaps([long(0, 60, 2), note(0.5, 60), note(1, 72), note(1, 65)], 'hard')
  assert.equal(over[0].d, 2)
  assert.ok(over.slice(1).every(t => (t.lane < 2) !== (over[0].lane < 2) && t.d === 0))
  assert.equal(over.length, 3)
  assert.equal(buildTaps([note(0, 72), note(0, 60)], 'normal').length, 1)
})

test('deathmatch ends on the first mistake, keeping the score', () => {
  const taps = buildTaps([note(1, 60), note(2, 62), note(3, 64)], 'deathmatch')
  const game = new GameScore(taps, 'deathmatch')
  game.touch(taps[0].lane, 1)
  game.touch((taps[1].lane + 1) % 4, 1.5)
  assert.ok(game.dead && game.done)
  assert.equal(game.score, 100)
  assert.equal(game.touch(taps[1].lane, 2), null)
})

test('deathmatch: a touch before the first tile is not a mistake', () => {
  const taps = buildTaps([note(1, 60), note(2, 62)], 'deathmatch')
  const game = new GameScore(taps, 'deathmatch')
  assert.equal(game.touch(taps[0].lane, 0.2), null)
  assert.ok(!game.dead)
  assert.equal(game.touch(taps[0].lane, 1)?.grade, 'perfect')
})

test('speedrun: single taps only, wrong lane costs a second', () => {
  const taps = buildTaps([note(0, 60), note(0, 72), note(0.05, 64), long(0.3, 62, 3)], 'speedrun')
  assert.ok(taps.every(t => t.d === 0))
  assert.equal(taps.length, 3)
  const run = new Speedrun(taps)
  assert.equal(run.touch((taps[0].lane + 1) % 4), false)
  taps.forEach(t => run.touch(t.lane))
  assert.ok(run.done)
  assert.equal(run.timeMs(4200), 5200)
})
