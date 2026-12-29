import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { NoteRow } from '../../lib/practice.ts'
import { chords } from '../common/notes.ts'
import { FINGER, ROW, STOP } from '../strings/model.ts'
import { VIOLIN_OPEN, violinNotes } from './model.ts'

const song = (...groups: number[][]) => violinNotes(groups.flatMap((g, i) => g.map((p): NoteRow => [i * 0.5, 0.5, p, 80, 1, 1])))
const grips = (notes: ReturnType<typeof song>) => chords(notes).map(c => c.map(n => n.place.slice(0, 3)))

test('first position with open strings for an easy tune', () => {
  assert.deepEqual(grips(song([69], [71], [73], [74], [76], [62], [64], [66], [67])).flat(),
    [[1, 0, 0], [1, 2, 1], [1, 4, 2], [1, 5, 3], [0, 0, 0], [2, 0, 0], [2, 2, 1], [2, 4, 2], [2, 5, 3]])
})

test('double stops above the fourth finger get a hand position and one finger per string', () => {
  for (const pair of [[72, 74], [71, 69], [63, 67]]) {
    const [low, high] = grips(song([67], pair, [69]))[1]
    assert.equal(Math.abs(low[ROW] - high[ROW]), 1)
    assert.ok(low[FINGER] >= 0 && high[FINGER] >= 0)
    assert.ok(low[FINGER] !== high[FINGER], `${pair}: ${low} ${high}`)
  }
})

test('every note has a finger the hand can reach, up to the top of the neck', () => {
  const notes = song(...Array.from({ length: 41 }, (_, i) => [55 + i]))
  for (const n of notes) {
    assert.equal(VIOLIN_OPEN[n.place[ROW]] + n.place[STOP], n.pitch)
    assert.ok(n.place[STOP] === 0 ? n.place[FINGER] === 0 : n.place[FINGER] >= 1 && n.place[FINGER] <= 4)
  }
})

test('two notes that only fit the lowest string: the upper one stays', () => {
  assert.deepEqual(grips(song([57, 59]))[0].map(p => p.length), [0, 3])
})

test('a note above the neck does not hide the one played with it', () => {
  assert.deepEqual(grips(song([60, 100]))[0], [[3, 5, 3], []])
})

test('the string written in the score is kept when only the finger is missing', () => {
  assert.deepEqual(violinNotes([[0, 0.5, 69, 80, 1, 1, [1, 7, -1, 1, 1]]])[0].place, [2, 7, 4, 1])
})
