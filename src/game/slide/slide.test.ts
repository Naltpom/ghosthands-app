import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildTaps, lanesOf, parseBests, switchTo, type GameEvent } from '../model.ts'
import { buildCalls, callAt } from './calls.ts'
import { bendAt, dropAt, EYE, FAR, FOCAL, frameOf, HIT_Z, LANES, noteZ, pick } from './track.ts'

const note = (t: number, pitch: number, d = 0.2, weight = pitch): GameEvent => ({ t, pitch, velocity: 80, d, weight, src: 0 })

test('two lanes: up is right, down is left, never more than two in a row on one side', () => {
  const up = buildTaps([60, 62, 64, 65, 67, 69].map((p, i) => note(i * 0.5, p)), 'slide')
  assert.deepEqual(up.map(t => t.lane), [1, 1, 0, 1, 1, 0])
  assert.equal(lanesOf('slide'), 2)
  assert.equal(lanesOf('hard'), 4)
  const down = buildTaps([note(0, 70), note(0.5, 60)], 'slide')
  assert.deepEqual(down.map(t => t.lane), [1, 0])
})

test('drum lanes fold onto the two hands', () => {
  const hits = [0, 1, 2, 3].map((lane, i) => ({ ...note(i, 40), lane }))
  assert.deepEqual(buildTaps(hits, 'slide').map(t => t.lane), [0, 1, 0, 1])
})

test('chords ask for both hands, but not on every beat', () => {
  const taps = buildTaps([0, 0.5, 1, 2].flatMap(t => [note(t, 60), note(t, 72)]), 'slide')
  const both = [0, 0.5, 1, 2].map(t => taps.filter(x => x.t === t).length)
  assert.deepEqual(both, [2, 1, 1, 2])
  for (const t of [0, 2]) assert.deepEqual(taps.filter(x => x.t === t).map(x => x.lane).sort(), [0, 1])
  assert.equal(taps.reduce((n, x) => n + x.notes.length, 0), 8)
})

test('a tap during a hold falls on the free hand', () => {
  const taps = buildTaps([note(0, 72, 2), note(0.5, 74), note(1, 76), note(1.5, 77)], 'slide')
  assert.ok(taps[0].d > 0)
  assert.ok(taps.slice(1).every(t => t.lane !== taps[0].lane))
})

test('calls announce holds, both hands and fast runs without cutting each other', () => {
  const tap = (t: number, lane = 0, d = 0) => ({ t, lane, d, notes: [] })
  const calls = buildCalls([tap(3, 0, 1), tap(8), tap(8, 1), ...[12, 12.3, 12.6, 12.9, 13.2, 13.5].map(t => tap(t))], 2)
  assert.deepEqual(calls.map(c => c.key), ['left', 'both', 'quick'])
  assert.equal(callAt(calls, 3.5), 'left')
  assert.equal(callAt(calls, 5), null)
  for (let i = 1; i < calls.length; i++) assert.ok(calls[i].from >= calls[i - 1].to)
})

test('a puck is on its target exactly at its note, and the ground never folds over itself', () => {
  assert.equal(noteZ(12, 12), HIT_Z)
  assert.ok(noteZ(13, 12) > HIT_Z)
  for (let z = 1.5; z < FAR; z++) assert.ok(dropAt(z, 0, EYE) > dropAt(z + 1, 0, EYE))
  assert.ok(Math.abs(dropAt(HIT_Z, 0, EYE) - (FOCAL * EYE) / HIT_Z) < 1)
  for (let s = -50; s < 3000; s += 7) assert.ok(Math.abs((bendAt(s, HIT_Z) * FOCAL) / HIT_Z) < 9)
})

test('the frame fits phones and tablets, the sled always reaches the bottom', () => {
  for (const [w, h] of [[360, 640], [390, 844], [412, 915], [360, 880], [800, 1280], [768, 1024]]) {
    const f = frameOf(w, h)
    assert.ok(f.w >= 389.9 && f.h - f.horizon <= 491, `${w}x${h}`)
  }
  assert.ok(Array.from({ length: 200 }, (_, i) => pick(i, 2)).every(x => x >= 0 && x < 1))
})

test('in landscape, each target sits over the middle of its touch strip and above the bottom edge', () => {
  for (const [w, h] of [[667, 375], [844, 390], [932, 430], [1024, 768]]) {
    const f = frameOf(w, h)
    const pad = (f.horizon + dropAt(HIT_Z, 0, f.eye)) * f.unit
    assert.ok(pad > h * 0.7 && pad < h * 0.85, `${w}x${h}`)
    for (const lanes of [2, 3, 4] as const) LANES[lanes].x.forEach((x, i) => {
      const at = (f.w / 2 + (x * FOCAL) / HIT_Z) * f.unit
      assert.equal(Math.floor((at / w) * lanes), i)
    })
  }
})

test('switching game keeps the difficulty', () => {
  assert.equal(switchTo('easy', true), 'slide')
  assert.equal(switchTo('hard', true), 'slide4')
  assert.equal(switchTo('speedrun', true), 'slide_speed')
  assert.equal(switchTo('slide3', false), 'normal')
  assert.equal(switchTo('speedrun', false), 'speedrun')
})

test('slide speedrun: single short pucks on four lanes', () => {
  const taps = buildTaps(Array.from({ length: 150 }, (_, i) => [note(i * 0.3, 60 + ((i * 5) % 12), 1), note(i * 0.3, 40)]).flat(), 'slide_speed')
  assert.equal(taps.length, 100)
  assert.ok(taps.every((t, i) => t.d === 0 && (!i || t.t > taps[i - 1].t)))
})

test('slide scores are kept on the phone', () => {
  assert.deepEqual(parseBests('{"12:slide":{"score":900,"stars":2}}'), { '12:slide': { score: 900, stars: 2 } })
})

test('three and four hands: every lane is used, two taps at once never share a thumb', () => {
  const tune = Array.from({ length: 60 }, (_, i) => [note(i * 0.5, 60 + ((i * 7) % 12), i % 9 === 0 ? 1.4 : 0.2), note(i * 0.5, 50 + (i % 5))]).flat()
  for (const [level, lanes] of [['slide3', 3], ['slide4', 4]] as const) {
    const taps = buildTaps(tune, level)
    assert.deepEqual([...new Set(taps.map(t => t.lane))].sort(), Array.from({ length: lanes }, (_, i) => i))
    const thumb = (l: number) => (l < lanes / 2 ? 0 : 1)
    taps.forEach((t, i) => taps.slice(i + 1).filter(u => u.t < t.t + Math.max(t.d, 0.01)).forEach(u => {
      assert.notEqual(u.lane, t.lane)
      if (lanes === 4) assert.notEqual(thumb(u.lane), thumb(t.lane))
    }))
  }
})

test('a held note in the middle is announced without a side', () => {
  const tap = (lane: number) => ({ t: 3, lane, d: 1, notes: [] })
  assert.deepEqual([0, 1, 2].map(l => buildCalls([tap(l)], 3)[0].key), ['left', 'hold', 'right'])
})
