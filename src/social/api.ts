import { call } from '../lib/api.ts'
import { qs as q } from '../lib/qs.ts'
import { friendsChanged, seenPosts, setBlocked, setMyProfile } from './live.ts'
import type { Comment, Conversation, Friends, Inbox, Page, Post, Profile, PublicProfile, Relation, ReportKind, Author, Motive, Sanction, PostStats } from './types.ts'

const APP = '/api/music/app'
const json = (method: string, body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) })
const h = (handle: string) => encodeURIComponent(handle)

const seen = <T extends Page<Post>>(page: T): T => { seenPosts(page.items); return page }
const seenOne = (post: Post): Post => { seenPosts([post]); return post }
const mine = <P extends Profile | null>(profile: P): P => { setMyProfile(profile); return profile }

export type Sort = 'top' | 'new' | 'easy' | 'hard'
export interface PostFilter { sort?: Sort; piece?: string; author?: string; instrument?: string; level?: number | null }

export const listPosts = (f: PostFilter, offset = 0) =>
  call<Page<Post>>(`${APP}/community?${q({ sort: f.sort ?? 'top', piece: f.piece, author: f.author, instrument: f.instrument, level: f.level ?? undefined, offset })}`).then(seen)
export const getPost = (id: number) => call<Post>(`${APP}/community/${id}`).then(seenOne)
export const getPostStats = (id: number) => call<PostStats>(`${APP}/community/${id}/stats`)
export const hallOfFame = (offset = 0) => call<Page<Post>>(`${APP}/hall-of-fame?offset=${offset}`).then(seen)
export const setPiece = (id: number, slug: string | null) => call<Post>(`${APP}/community/${id}/piece`, json('PUT', { piece_slug: slug })).then(seenOne)

export const myProfile = () => call<{ profile: Profile | null }>(`${APP}/profile`).then(d => mine(d.profile))
export const saveProfile = (p: Omit<Profile, 'display_name'> & { display_name: string }) => call<{ profile: Profile }>(`${APP}/profile`, json('PUT', p)).then(d => mine(d.profile))
export const markOnboarding = (version: number) => call<{ profile: Profile }>(`${APP}/profile/onboarding`, json('PUT', { version })).then(d => d.profile)
export const handleAvailable = (handle: string) => call<{ available: boolean }>(`${APP}/handles/${h(handle)}`).then(d => d.available)
export const getUser = (handle: string) => call<PublicProfile>(`${APP}/users/${h(handle)}`).then(p => { seenPosts(p.latest); return p })
export const searchUsers = (text: string) => call<{ users: Author[] }>(`${APP}/users?${q({ q: text })}`).then(d => d.users)

export const listComments = (id: number, before?: number) => call<{ items: Comment[]; next_before: number | null }>(`${APP}/community/${id}/comments?${q({ before })}`)
export const addComment = (id: number, body: string) => call<Comment>(`${APP}/community/${id}/comments`, json('POST', { body }))
export const deleteComment = (id: number) => call<void>(`${APP}/comments/${id}`, { method: 'DELETE' })

export const report = (kind: ReportKind, target: number | string, motive: Motive, reason = '') =>
  call<void>(`${APP}/reports`, json('POST', { kind, motive, reason, ...(typeof target === 'string' ? { handle: target } : { target_id: target }) }))
export const block = (handle: string) => call<void>(`${APP}/blocks/${h(handle)}`, { method: 'PUT' }).then(() => setBlocked(handle, true))
export const unblock = (handle: string) => call<void>(`${APP}/blocks/${h(handle)}`, { method: 'DELETE' }).then(() => setBlocked(handle, false))
export const listBlocks = () => call<{ users: Author[] }>(`${APP}/blocks`).then(d => d.users)

export const listFriends = () => call<Friends>(`${APP}/friends`)
const relation = (method: 'PUT' | 'DELETE') => (handle: string) =>
  call<{ status: Relation }>(`${APP}/friends/${h(handle)}`, { method }).then(d => { friendsChanged(); return d.status })
export const addFriend = relation('PUT')
export const removeFriend = relation('DELETE')

export const inbox = () => call<Inbox>(`${APP}/messages`)
export const conversation = (handle: string, before?: number) => call<Conversation>(`${APP}/messages/${h(handle)}?${q({ before })}`)
export const sendMessage = (handle: string, body: string, submissionId?: number) =>
  call<{ state: string }>(`${APP}/messages/${h(handle)}`, json('POST', { body, submission_id: submissionId ?? null }))
export const answerRequest = (handle: string, accept: boolean) => call<{ state: string }>(`${APP}/messages/${h(handle)}/${accept ? 'accept' : 'decline'}`, { method: 'PUT' })

export const listSanctions = (mark = true) => call<{ items: Sanction[]; unseen: number }>(`${APP}/sanctions${mark ? '' : '?mark=false'}`)
export const appealSanction = (id: number, body: string) => call<Sanction>(`${APP}/sanctions/${id}/appeal`, json('POST', { body }))
