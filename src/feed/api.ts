import { call } from '../lib/api.ts'
import { seenCards } from '../social/live.ts'
import type { Comment } from '../social/types.ts'
import { feedQuery } from './logic.ts'
import type { FeedAction, FeedCard, FeedPage, FeedTab, Liker } from './types.ts'

const APP = '/api/music/app'

export const getFeed = (tab: FeedTab, loaded: FeedCard[], installId: string, instruments: string[], level?: number | null) =>
  call<FeedPage>(`${APP}/feed?${feedQuery(tab, loaded, installId, instruments, level)}`).then(page => { seenCards(page.items); return page })

export const sendEvents = (installId: string, events: { item: string; action: FeedAction; ms: number }[]) =>
  call<void>(`${APP}/feed/events`, { method: 'POST', body: JSON.stringify({ install_id: installId, events }) })

export const getLikers = (key: string) => call<{ items: Liker[]; total: number }>(`${APP}/feed/${key}/likers`)

export const setSheetLike = (id: number, on: boolean) =>
  call<{ likes: number; liked: boolean }>(`${APP}/sheets/${id}/like`, { method: on ? 'PUT' : 'DELETE' })

export const listSheetComments = (id: number, before?: number) =>
  call<{ items: Comment[]; next_before: number | null }>(`${APP}/sheets/${id}/comments${before ? `?before=${before}` : ''}`)
export const addSheetComment = (id: number, body: string) =>
  call<Comment>(`${APP}/sheets/${id}/comments`, { method: 'POST', body: JSON.stringify({ body }) })
