import * as Application from 'expo-application'
import { Platform } from 'react-native'
import { call } from '../lib/api'
import { filePart } from '../lib/upload'
import { deviceName, type Scores } from './model'

const APP = '/api/music/app/feedback'
const ADMIN = '/api/admin/music/feedback'
const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) })

export const KINDS = ['bug', 'idea', 'other'] as const
export type Kind = (typeof KINDS)[number]
export const STATUSES = ['new', 'doing', 'done'] as const
export type Status = (typeof STATUSES)[number]
export interface Message { id: number; team: boolean; body: string; created_at: string }
export interface Feedback {
  id: number; kind: Kind | 'rating'; status: Status; body: string; ratings: Scores | null; messages: Message[]; created_at: string
}

/** Joint à chaque avis : version de l'app, modèle et système du téléphone. */
export const context = {
  platform: Platform.OS === 'ios' ? 'ios' : 'android',
  version: `${Application.nativeApplicationVersion ?? '0'}+${Application.nativeBuildVersion ?? '0'}`,
  device: deviceName(Platform.OS, Platform.Version, Platform.constants ?? {}),
}

export const myFeedback = () => call<{ items: Feedback[] }>(APP).then(d => d.items)
export const sendFeedback = (f: { kind: Kind; body: string; screen: string; song?: string }) =>
  call<{ id: number }>(APP, json('POST', { ...f, ...context })).then(d => d.id)
export const writeBack = (id: number, body: string) => call<Feedback>(`${APP}/${id}/messages`, json('POST', { body }))
export function attachCapture(id: number, uri: string, type: string): Promise<void> {
  const body = new FormData()
  body.append('file', filePart(uri, 'capture', type))
  return call<void>(`${APP}/${id}/image`, { method: 'PUT', body })
}
export const ratingDue = () => call<{ due: boolean }>(`${APP}/ask`).then(d => d.due)
export const ratingSeen = () => call<void>(`${APP}/ask/seen`, { method: 'POST' })
export const sendRating = (scores: Scores, body: string) => call<void>(`${APP}/rating`, json('POST', { ...scores, body, ...context }))

export interface AdminFeedback extends Feedback {
  user_id: number; name: string; handle: string | null; screen: string | null; song: string | null; platform: 'android' | 'ios'
  version: string; device: string; image: boolean; last_seen_at: string | null
}
export const listFeedback = (status: Status, offset: number) =>
  call<{ items: AdminFeedback[]; next_offset: number | null }>(`${ADMIN}?status=${status}&offset=${offset}`)
export const ratingAverages = () => call<{ count: number } & Record<keyof Scores, number | null>>(`${ADMIN}/ratings`)
export const answerFeedback = (id: number, body: { status?: Status; reply?: string }) => call<AdminFeedback>(`${ADMIN}/${id}`, json('PATCH', body))
export const capturePath = (id: number) => `${ADMIN}/${id}/image`
