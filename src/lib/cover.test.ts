import assert from 'node:assert/strict'
import { test } from 'node:test'
import { notesCover, seededCover } from './cover.ts'
import type { NoteRow } from './practice.ts'

test('seededCover est stable et reste dans le cadre', () => {
  const a = seededCover(42, 12)
  assert.deepEqual(a, seededCover(42, 12))
  assert.notDeepEqual(a, seededCover(43, 12))
  assert.ok(a.length > 0 && a.every(n => n.lane >= 0 && n.lane < 4 && n.y >= 0 && n.y < 1))
})

test('notesCover garde la fenêtre, met la note la plus tardive en haut', () => {
  const notes: NoteRow[] = [[0.5, 0.1, 60, 80, 0, 0], [1, 0.1, 72, 80, 0, 0], [3.9, 0.1, 48, 80, 0, 0], [9, 0.1, 60, 80, 0, 0]]
  const out = notesCover(notes, false, 0, 4)
  assert.equal(out.length, 3)
  const late = out.find(n => n.y < 0.1)
  assert.ok(late && late.lane === 0)
})
