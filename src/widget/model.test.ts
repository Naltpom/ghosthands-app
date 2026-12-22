import assert from 'node:assert/strict'
import { test } from 'node:test'
import { translator } from '../lib/i18n.ts'
import { DAYS_AHEAD, widgetState } from './model.ts'

const t = translator('en')
const days = ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22']
const progress = (seconds: number[], extra = {}) => ({
  streak: 5, streak_seconds: 60, today_seconds: seconds[6], frozen: ['2026-12-18'], freezes: 0,
  week: days.map((day, i) => ({ day, seconds: seconds[i] })),
  songs: [{ sheet_id: 7, title: 'Swan Lake', seconds: 90, best_tempo: 100, mastered: false }], ...extra,
})

test('sans compte : aucun jour, le texte invite à se connecter', () => {
  const s = widgetState(null, t, 'en')
  assert.deepEqual(s.days, [])
  assert.equal(s.resume, null)
  assert.equal(s.texts.start, 'Sign in to keep a streak.')
})

test('jour joué : fait aujourd’hui, à jouer demain, série perdue après-demain sans gel', () => {
  const { days: d, resume } = widgetState(progress([90, 90, 0, 90, 90, 90, 90]), t, 'en')
  assert.equal(d.length, DAYS_AHEAD)
  assert.deepEqual([d[0].day, d[0].count, d[0].status, d[0].done, d[0].week, d[0].open],
    ['2026-12-22', '5', 'Done today', true, 'ppfpppp', '/progress'])
  assert.deepEqual([d[1].day, d[1].count, d[1].status, d[1].done, d[1].week, d[1].open],
    ['2026-12-23', '5', 'Play 1 min', false, 'pfppppt', '/play/7'])
  assert.deepEqual([d[2].count, d[2].lit, d[2].week], ['0', false, 'fppppmt'])
  assert.deepEqual(resume, { title: 'Swan Lake', label: 'Continue', open: '/play/7' })
})

test('jour pas encore joué : perdue dès demain, sauf avec assez de gels', () => {
  const seconds = [90, 90, 0, 90, 90, 90, 0]
  assert.deepEqual(widgetState(progress(seconds), t, 'en').days.slice(0, 2).map(d => d.count), ['5', '0'])
  const kept = widgetState(progress(seconds, { freezes: 2 }), t, 'en').days
  assert.deepEqual(kept.slice(0, 4).map(d => d.count), ['5', '5', '5', '0'])
  assert.equal(kept[2].week, 'fpppfft')
  assert.equal(kept[3].week, 'pppmmmt')
})

test('premier jour : rien à reprendre, le bouton ouvre les morceaux', () => {
  const s = widgetState(progress([0, 0, 0, 0, 0, 0, 0], { streak: 0, songs: [], frozen: [] }), t, 'en')
  assert.deepEqual(s.resume, { title: 'Pick your first song', label: 'Play', open: '/library' })
  assert.deepEqual([s.days[0].count, s.days[0].lit, s.days[0].status], ['0', false, 'Play 1 min'])
})
