import { call } from './api'
import { CONSENT_TERMS, type Composition, type CompositionSummary, type Draft, type Submission } from './compose'

const BASE = '/api/music/app/compositions'
const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) })

export const listCompositions = () =>
  call<{ compositions: CompositionSummary[]; limit: number }>(BASE).then(d => d.compositions)
export const getComposition = (id: number) => call<Composition>(`${BASE}/${id}`)
export const createComposition = (draft: Draft) => call<Composition>(BASE, json('POST', { ...draft, instrument: draft.instrument ?? 'batterie' }))
export const saveComposition = (id: number, draft: Draft, version: number) =>
  call<Composition>(`${BASE}/${id}`, json('PUT', { ...draft, instrument: draft.instrument ?? 'batterie', version }))
export const deleteComposition = (id: number) => call<void>(`${BASE}/${id}`, { method: 'DELETE' })
export const submitComposition = (id: number, creditName: string) =>
  call<{ submission: Submission }>(`${BASE}/${id}/submission`, json('PUT', { credit_name: creditName, consent: true, terms: CONSENT_TERMS }))
    .then(d => d.submission)
export const withdrawSubmission = (id: number) => call<{ submission: null }>(`${BASE}/${id}/submission`, { method: 'DELETE' })
