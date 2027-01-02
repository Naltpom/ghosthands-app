import { ApiError, call } from './api'
import { dropSong, patchSong, putSong, setSongs, settled, writing } from './mySongs'
import { posted } from '../social/live'
import { filePart } from './upload'
import { CONSENT_TERMS, type CommunityGroove, type Composition, type CompositionSummary, type Draft, type Shares, type SharedGroove, type Submission } from './compose'

const BASE = '/api/music/app/compositions'
const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) })

/** Relit « My songs » une fois les écritures en cours terminées. */
export async function loadMySongs(): Promise<void> {
  await settled()
  const d = await call<{ compositions: CompositionSummary[]; limit: number; shares: Shares }>(BASE)
  setSongs(d.compositions, d.shares)
}

const kept = (c: Composition): Composition => { putSong(c); return c }

/** Refus d'un partage au-delà du forfait du mois. */
export const shareLimit = (e: unknown): Shares | null => {
  const detail = e instanceof ApiError && e.status === 403 ? e.body.detail as { code?: string } & Shares | undefined : undefined
  return detail?.code === 'share_limit' ? { used: detail.used, limit: detail.limit } : null
}
export const getComposition = (id: number) => call<Composition>(`${BASE}/${id}`).then(kept)
export const createComposition = (draft: Draft) => call<Composition>(BASE, json('POST', { ...draft, instrument: draft.instrument ?? 'batterie' })).then(kept)
export function saveComposition(id: number, draft: Draft, version: number): Promise<Composition> {
  const body = { ...draft, instrument: draft.instrument ?? 'batterie' }
  patchSong(id, { title: body.title, bpm: body.bpm, bars: body.bars, beats_per_bar: body.beats_per_bar, instrument: body.instrument,
    updated_at: new Date().toISOString() })
  return writing(call<Composition>(`${BASE}/${id}`, json('PUT', { ...body, version })).then(kept))
}
export const deleteComposition = (id: number) =>
  writing(call<void>(`${BASE}/${id}`, { method: 'DELETE' }).then(() => { dropSong(id); posted() }))
export const submitComposition = (id: number, creditName: string, level?: number, friendsOnly = false) =>
  call<{ submission: Submission }>(`${BASE}/${id}/submission`,
    json('PUT', { credit_name: creditName, consent: true, terms: CONSENT_TERMS, level, friends_only: friendsOnly }))
    .then(d => { patchSong(id, { submission: d.submission }); posted(); return d.submission })

export type ImageSlot = 'image' | 'background'

/** Image (carrée) ou fond (vertical) déjà recadrés par le sélecteur ; l'API les ré-encode. */
export function setCompositionImage(id: number, uri: string, slot: ImageSlot = 'image'): Promise<string | null> {
  const body = new FormData()
  body.append('file', filePart(uri, `${slot}.jpg`, 'image/jpeg'))
  return call<Record<ImageSlot, string | null>>(`${BASE}/${id}/${slot}`, { method: 'PUT', body }).then(d => d[slot])
}
export const setFeedBackdrop = (id: number, backdrop: string | null) =>
  call<{ backdrop: string | null }>(`${BASE}/${id}/backdrop`, json('PUT', { backdrop })).then(d => d.backdrop)
export const removeCompositionImage = (id: number, slot: ImageSlot = 'image') =>
  call<Record<ImageSlot, null>>(`${BASE}/${id}/${slot}`, { method: 'DELETE' })
export const withdrawSubmission = (id: number) => call<void>(`${BASE}/${id}/submission`, { method: 'DELETE' })
  .then(() => { patchSong(id, { submission: null }); posted() })

export const shareComposition = (id: number) => call<{ share_url: string }>(`${BASE}/${id}/share`, { method: 'PUT' }).then(d => d.share_url)
export const unshareComposition = (id: number) => call<{ share_url: null }>(`${BASE}/${id}/share`, { method: 'DELETE' })
export const getShared = (token: string) => call<SharedGroove>(`/api/music/app/shared/${encodeURIComponent(token)}`)
export const remix = (from: { token: string } | { submission_id: number }) => call<Composition>(`${BASE}/remix`, json('POST', from)).then(kept)

const COMMUNITY = '/api/music/app/community'
export const listCommunity = (sort: 'top' | 'new', offset = 0) =>
  call<{ items: CommunityGroove[]; next_offset: number | null }>(`${COMMUNITY}?sort=${sort}&offset=${offset}`)
export type CommunityDetail = CommunityGroove & { notes: Draft['notes'] }
export const getCommunity = (id: number) => call<CommunityDetail>(`${COMMUNITY}/${id}`)
export const setVote = (id: number, on: boolean) =>
  call<CommunityGroove>(`${COMMUNITY}/${id}/vote`, { method: on ? 'PUT' : 'DELETE' })
