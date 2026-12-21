import assert from 'node:assert/strict'
import { test } from 'node:test'
import { boardRows, boardSummary, type Board, type BoardEntry } from './board.ts'

const entry = (rank: number, mine = false): BoardEntry => ({ rank, handle: `p${rank}`, score: 1000 - rank, stars: 1, mine })
const board = (top: number[], around: number[], me?: number): Board => ({
  level: 'normal', total: 30, me: null,
  top: top.map(r => entry(r, r === me)), around: around.map(r => entry(r, r === me)),
})
const shape = (b: Board, head: number) =>
  boardRows(b, head).map(r => (r.kind === 'gap' ? `…${r.more}` : `${r.entry.rank}${r.entry.mine ? '*' : ''}`))

const ten = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

test('top 10 puis saut puis 3 devant, soi, 1 derrière', () => {
  assert.deepEqual(shape(board(ten, [17, 18, 19, 20, 21], 20), 10), ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '…6', '17', '18', '19', '20*', '21'])
})

test('pas de saut quand les voisins suivent le top', () => {
  assert.deepEqual(shape(board(ten, [11, 12, 13], 12), 10).slice(9), ['10', '11', '12*', '13'])
})

test('joueur dans le top : rien de plus', () => {
  assert.deepEqual(shape(board(ten, [], 4), 10), ten.map(String).map(s => (s === '4' ? '4*' : s)))
})

test('version courte : top 3 puis les voisins, pris dans le top si besoin', () => {
  assert.deepEqual(shape(board(ten, [], 8), 3), ['1', '2', '3', '…1', '5', '6', '7', '8*', '9'])
  assert.deepEqual(shape(board(ten, [], 5), 3), ['1', '2', '3', '4', '5*', '6'])
  assert.deepEqual(shape(board(ten, [17, 18, 19, 20, 21], 20), 3), ['1', '2', '3', '…13', '17', '18', '19', '20*', '21'])
})

test('résumé : le premier et son meilleur score, rien quand le classement est vide', () => {
  assert.equal(boardSummary(board([], [])), null)
  const mine = { ...board([1, 2], [12]), me: entry(12, true) }
  assert.deepEqual(boardSummary(mine), { leader: { handle: 'p1', score: (999).toLocaleString() }, best: (988).toLocaleString() })
  const first = { ...board([1, 2], [], 1), me: entry(1, true) }
  assert.deepEqual(boardSummary(first), { leader: null, best: (999).toLocaleString() })
})
