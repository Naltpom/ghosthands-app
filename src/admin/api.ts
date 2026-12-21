import { call, type Entitlement } from '../lib/api'
import type { Draft } from '../lib/compose'
import type { Motive, ReportKind } from '../social/types'
import type { Activity } from './activity'
import type { MemberInsights, Overview, Scope } from './insights'

const S = '/api/admin/music/social'
const A = '/api/admin/music'
const send = <T>(method: string, path: string, body?: unknown) =>
  call<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) })

export interface Page<T> { items: T[]; next_offset: number | null }

export interface Todo { reports: number; checks: number; appeals: number; beta: number }
export const getTodo = () => call<Todo>('/api/music/app/admin/todo')
export const unlock = (code: string, kind: 'totp' | 'recovery') =>
  send<void>('POST', '/api/music/app/admin/unlock', { code, kind })

export interface Preview {
  gone?: boolean; title?: string; credit_name?: string; body?: string; handle?: string; display_name?: string; bio?: string
  image?: string | null
}
export interface Report {
  id: number; kind: ReportKind; motive: Motive; reason: string; created_at: string; reporter: string | null
  author: string | null; target: Preview
}
export const getReports = (offset: number) => call<Page<Report>>(`${S}/reports?status=open&offset=${offset}`)
export const resolveReport = (id: number, action: 'hide' | 'dismiss') => send<Report>('PATCH', `${S}/reports/${id}`, { action })

export type CheckGrid = Pick<Draft, 'beats_per_bar' | 'steps_per_beat' | 'bars' | 'notes' | 'instrument'> & {
  title: string; bpm: number; image: string | null
}
export interface Check {
  id: number; author: string | null; credit_name: string; current: CheckGrid; changed: { notes: boolean; image: boolean } | null
  late: boolean; votes: number; comments: number
}
export const getChecks = (offset: number) => call<Page<Check>>(`${S}/reviews?offset=${offset}`)
export const postCheck = (id: number, action: 'ok' | 'hide_post' | 'hide_image', motive: Motive = 'other') =>
  send<void>('POST', `${S}/reviews/${id}`, { action, motive })

export interface Appeal {
  id: number; kind: ReportKind; motive: Motive; preview: Preview; appeal: string; appeal_at: string; author: string | null
}
export const getAppeals = (offset: number) => call<Page<Appeal>>(`${S}/appeals?status=pending&offset=${offset}`)
export const decideAppeal = (id: number, action: 'uphold' | 'reverse') => send<Appeal>('PATCH', `${S}/appeals/${id}`, { action })

export type GiftPlan = 'player' | 'creator'
export interface Member {
  id: number; email: string; name: string; handle: string | null; created_at: string | null; last_login: string | null
  status: 'active' | 'blocked'; role: 'member' | 'admin'; owner: boolean; orders: number
  gift: { plan: GiftPlan; ends_at: string | null } | null
  signup_app: string | null; activity: Activity[]; beta: boolean
}
export const getMembers = (q: string) =>
  call<{ total: number; items: Member[] }>(`/api/music/admin/members${q ? `?q=${encodeURIComponent(q)}` : ''}`)
export const getMember = (id: number) => call<Member>(`/api/music/admin/members/${id}`)
export const putMember = (id: number, body: { status?: Member['status']; gift?: { plan: GiftPlan | null; ends_at?: string | null } }) =>
  send<Member>('PUT', `/api/music/admin/members/${id}`, body)

export interface MemberModeration {
  entitlement?: Entitlement
  counts: { posts: number; comments: number; reports_open: number; reports: number; reports_made: number }
}
export const getMemberModeration = (id: number) => call<MemberModeration>(`${S}/members/${id}`)

export type BetaStatus = 'pending' | 'invited'
export interface BetaSignup {
  id: number; email: string; name: string; platform: 'android' | 'ios'; play_email: string | null; status: BetaStatus
  lang: string; created_at: string | null; notified_at: string | null; reminded_at: string | null; connected: boolean
  can_notify: boolean
}
export type BetaPlatform = BetaSignup['platform']
export const getBeta = (o: { status: BetaStatus; platform?: BetaPlatform; q?: string }, offset: number) => {
  const qs = new URLSearchParams({ status: o.status, offset: String(offset), limit: '50' })
  if (o.platform) qs.set('platform', o.platform)
  if (o.q) qs.set('q', o.q)
  return call<Page<BetaSignup>>(`${A}/beta?${qs}`)
}
export const patchBeta = (id: number, status: BetaStatus) => send<BetaSignup>('PATCH', `${A}/beta/${id}`, { status })
export const getPlayEmails = () => call<{ emails: string[] }>(`${A}/beta/play-emails`).then(d => d.emails)
export interface BetaEmail { to: string; subject: string; text: string }
export const getBetaEmail = (id: number) => call<BetaEmail>(`${A}/beta/${id}/email`)
export const sendBetaEmail = (id: number, subject: string, text: string) =>
  send<{ notified_at: string }>('POST', `${A}/beta/${id}/email`, { subject, text })

export const getOverview = (scope: Scope, days: number) => call<Overview>(`${A}/insights?scope=${scope}&days=${days}`)
export const getMemberInsights = (id: number) => call<MemberInsights>(`${A}/insights/members/${id}`)
