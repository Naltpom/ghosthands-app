import { call } from '../lib/api.ts'

export const KINDS = ['likes', 'comments', 'friends', 'messages', 'requests', 'daily', 'songday', 'streak', 'scores', 'comeback', 'offers'] as const
export type Kind = typeof KINDS[number]
export type Kinds = Record<Kind, boolean>

const PATH = '/api/music/app/notifications'

export const getKinds = () => call<{ kinds: Kinds }>(PATH).then(d => d.kinds)
export const setKind = (kind: Kind, on: boolean) =>
  call<{ kinds: Kinds }>(PATH, { method: 'PUT', body: JSON.stringify({ [kind]: on }) }).then(d => d.kinds)
/** Décalage horaire du téléphone envoyé avec le jeton : les rappels partent à son heure locale. */
export const saveToken = (token: string, lang: string) =>
  call<void>('/api/music/app/push', { method: 'PUT', body: JSON.stringify({ token, lang, utc_offset: -new Date().getTimezoneOffset() }) })
