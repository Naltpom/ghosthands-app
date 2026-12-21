import { ApiError, call } from './api'
import { filePart } from './upload'
import { CONSENT_TERMS, type CommunityGroove, type Composition, type CompositionSummary, type Draft, type Shares, type SharedGroove, type Submission } from './compose'

const BASE = '/api/music/app/compositions'
const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) })

export const listCompositions = () => call<{ compositions: CompositionSummary[]; limit: number; shares: Shares }>(BASE)

/** Refus d'un partage au-delà du forfait du mois. */
export const shareLimit = (e: unknown): Shares | null => {
  const detail = e instanceof ApiError && e.status === 403 ? e.body.detail as { code?: string } & Shares | undefined : undefined
  return detail?.code === 'share_limit' ? { used: detail.used, limit: detail.limit } : null
}
export const getComposition = (id: number) => call<Composition>(`${BASE}/${id}`)
export const createComposition = (draft: Draft) => call<Composition>(BASE, json('POST', { ...draft, instrument: draft.instrument ?? 'batterie' }))
export const saveComposition = (id: number, draft: Draft, version: number) =>
  call<Composition>(`${BASE}/${id}`, json('PUT', { ...draft, instrument: draft.instrument ?? 'batterie', version }))
export const deleteComposition = (id: number) => call<void>(`${BASE}/${id}`, { method: 'DELETE' })
export const submitComposition = (id: number, creditName: string, level?: number, friendsOnly = false) =>
  call<{ submission: Submission }>(`${BASE}/${id}/submission`,
    json('PUT', { credit_name: creditName, consent: true, terms: CONSENT_TERMS, level, friends_only: friendsOnly }))
    .then(d => d.submission)

export type ImageSlot = 'image' | 'background'

/** Image (carrée) ou fond (vertical) déjà recadrés par le sélecteur ; l'API les ré-encode. */
export function setCompositionImage(id: number, uri: string, slot: ImageSlot = 'image'): Promise<string | null> {
  const body = new FormData()
  body.append('file', filePart(uri, `${slot}.jpg`, 'image/jpeg'))
  return call<Record<ImageSlot, string | null>>(`${BASE}/${id}/${slot}`, { method: 'PUT', body }).then(d => d[slot])
}
export const removeCompositionImage = (id: number, slot: ImageSlot = 'image') =>
  call<Record<ImageSlot, null>>(`${BASE}/${id}/${slot}`, { method: 'DELETE' })
export const withdrawSubmission = (id: number) => call<{ submission: null }>(`${BASE}/${id}/submission`, { method: 'DELETE' })

export const shareComposition = (id: number) => call<{ share_url: string }>(`${BASE}/${id}/share`, { method: 'PUT' }).then(d => d.share_url)
export const unshareComposition = (id: number) => call<{ share_url: null }>(`${BASE}/${id}/share`, { method: 'DELETE' })
export const getShared = (token: string) => call<SharedGroove>(`/api/music/app/shared/${encodeURIComponent(token)}`)
export const remix = (from: { token: string } | { submission_id: number }) => call<Composition>(`${BASE}/remix`, json('POST', from))

const COMMUNITY = '/api/music/app/community'
export const listCommunity = (sort: 'top' | 'new', offset = 0) =>
  call<{ items: CommunityGroove[]; next_offset: number | null }>(`${COMMUNITY}?sort=${sort}&offset=${offset}`)
export const getCommunity = (id: number) => call<CommunityGroove & { notes: Draft['notes'] }>(`${COMMUNITY}/${id}`)
export const setVote = (id: number, on: boolean) =>
  call<CommunityGroove>(`${COMMUNITY}/${id}/vote`, { method: on ? 'PUT' : 'DELETE' })
