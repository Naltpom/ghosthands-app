import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { FeedCard } from '../feed/types.ts'
import { liveCards, livePost, livePosts, NO_LIVE, touchOfPost, withComments, withRename, withTouches } from './liveModel.ts'
import type { Post } from './types.ts'

const author = (handle: string) => ({ handle, display_name: handle })
const post = (id: number, handle = 'ana', mine = false) => ({ id, votes: 2, voted: false, comments: 1, piece: null, author: author(handle), mine }) as Post
const card = (id: number, handle = 'ana') => ({ key: `p${id}`, id, likes: 2, liked: false, comments: 1, author: author(handle) }) as FeedCard

test('a like shows on every copy of the post, in lists and in the feed', () => {
  const live = withTouches(NO_LIVE, [['p1', { likes: 3, liked: true, comments: 1 }]])
  assert.deepEqual([livePost(post(1), live).votes, livePost(post(1), live).voted], [3, true])
  assert.deepEqual([liveCards([card(1)], live)[0].likes, liveCards([card(1)], live)[0].liked], [3, true])
  const other = post(2)
  assert.equal(livePost(other, live), other)
})

test('the feed does not erase the original piece known from a post, and the same values change nothing', () => {
  const live = withTouches(NO_LIVE, [['p1', { ...touchOfPost(post(1)), piece: { slug: 'a', title: 'A' } }]])
  const next = withTouches(live, [['p1', { likes: 9 }]])
  assert.equal(livePost(post(1), next).piece?.slug, 'a')
  assert.equal(withTouches(next, [['p1', { likes: 9 }]]), next)
})

test('comment counts follow and never go below zero', () => {
  const live = withTouches(NO_LIVE, [['p1', touchOfPost(post(1))]])
  assert.equal(livePost(post(1), withComments(live, 'p1', 1)).comments, 2)
  assert.equal(livePost(post(1), withComments(live, 'p1', -5)).comments, 0)
  assert.equal(withComments(NO_LIVE, 'p1', 1), NO_LIVE)
})

test('a blocked author disappears everywhere', () => {
  const live = { ...NO_LIVE, blocked: new Set(['bob']) }
  assert.deepEqual(livePosts([post(1), post(2, 'bob')], live).map(p => p.id), [1])
  assert.deepEqual(liveCards([card(1), card(2, 'bob')], live).map(c => c.id), [1])
})

test('a new handle replaces the old ones, and going back to the first one works', () => {
  const b = withRename(NO_LIVE, 'a', author('b'))
  const c = withRename(b, 'b', author('c'))
  assert.equal(livePost(post(1, 'a'), c).author?.handle, 'c')
  const back = withRename(c, 'c', author('a'))
  assert.equal(livePost(post(1, 'b'), back).author?.handle, 'a')
  assert.equal(livePost(post(1, 'a'), back).author?.handle, 'a')
})

test('a new display name alone shows too', () => {
  const live = withRename(NO_LIVE, 'a', { handle: 'a', display_name: 'Ana' })
  assert.equal(livePost(post(1, 'a'), live).author?.display_name, 'Ana')
})
