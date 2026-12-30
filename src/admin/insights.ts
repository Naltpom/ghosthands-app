import type { Level } from '../game/model.ts'
import { appActivity, type Activity } from './activity.ts'

export type Scope = 'beta' | 'all'
export type Step = 'joined' | 'opened' | 'onboarding' | 'played' | 'game' | 'returned'
export type Feature = 'play_start' | 'game_start' | 'feed' | 'favorite' | 'post' | 'share' | 'challenge_sent' |
  'referral_sent' | 'offer_view' | 'purchase'

export interface Overview {
  scope: Scope; days: number; size: number; online: number; active_today: number; active: number
  practice_seconds: number; games: number
  by_day: { day: string; users: number; signups: number; first_logins: number }[]
  /** Moyennes par plage horaire (heure de Paris) et par jour, lundi d'abord ; un jour jamais vécu est null. */
  habits?: { days: number; slot_hours: number; slots: number[]; weekdays: (number | null)[] }
  countries?: { code: string; users: number }[]
  funnel: { step: Step; users: number }[]
  features: { name: Feature; users: number }[]
  songs: { id: number; title: string; users: number; seconds: number }[]
  screens: { name: string; users: number; views: number }[]
  idle: { id: number; name: string; handle: string | null; stage: Step; last_seen_at: string | null; platform: string | null }[]
}

export type TimelineItem = { at: string } & (
  | { kind: EventKind; platform: string; version: string; song: string | null; title: string | null; detail: string | null
      value: number | null }
  | { kind: 'screens'; screens: { name: string; count: number }[] }
  | { kind: 'practice'; title: string; seconds: number }
  | { kind: 'score'; title: string | null; level: Level; score: number; stars: number }
  | { kind: 'favorite'; title: string | null }
  | { kind: 'post'; title: string }
  | { kind: 'feed'; views: number; likes: number })

export type EventKind = 'app_open' | 'signup' | 'onboarding_done' | 'offer_view' | 'purchase' | 'share' | 'challenge_sent' |
  'referral_sent' | 'calibrated' | 'play_start' | 'play_end' | 'game_start' | 'game_end'

export type Did = 'opened' | 'onboarding' | 'played' | 'game' | 'offers' | 'shared'

export interface MemberInsights {
  beta: { platform: 'android' | 'ios'; status: string; created_at: string } | null
  first_open_at: string | null
  app: { platform: string; version: string } | null
  totals: { active_days: number; practice_seconds: number; games: number; songs: number; favorites: number; posts: number; comments: number }
  calendar: { day: string; seconds: number; active: boolean }[]
  steps: Record<Did, boolean>
  songs: { id: number; title: string; seconds: number; best_tempo: number; mastered: boolean; scores: { level: Level; score: number; stars: number }[] }[]
  timeline: TimelineItem[]
}

/** « 11 h 40 », « 47 min » : assez précis pour juger d'un usage, sans secondes. */
export function duration(seconds: number): string {
  const min = Math.round(seconds / 60)
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const rest = min % 60
  return rest ? `${h} h ${String(rest).padStart(2, '0')}` : `${h} h`
}

export const percent = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0)

/** Rang de la plus grande valeur, -1 si tout est à zéro. */
export const peak = (values: number[]) => {
  const max = Math.max(0, ...values)
  return max ? values.indexOf(max) : -1
}

export type MemberFilter = 'all' | 'app' | 'beta' | 'idle' | 'blocked'
export type PlanFilter = 'any' | 'free' | 'player' | 'creator'
export type PhoneFilter = 'any' | 'ios' | 'android'
export type MemberSort = 'seen' | 'signup'
const WEEK = 7 * 86_400_000

interface Filterable { plan: 'player' | 'creator' | null; beta: boolean; status: 'active' | 'blocked'; activity: Activity[] }

export function matches(m: Filterable, f: MemberFilter, plan: PlanFilter, phone: PhoneFilter, now: number): boolean {
  if (plan !== 'any' && (m.plan ?? 'free') !== plan) return false
  if (phone !== 'any' && appActivity(m.activity)?.platform !== phone) return false
  switch (f) {
    case 'all': return true
    case 'beta': return m.beta
    case 'blocked': return m.status === 'blocked'
    case 'app': return !!appActivity(m.activity)
    case 'idle': {
      const app = appActivity(m.activity)
      return !!app && now - Date.parse(app.last_seen_at) >= WEEK
    }
  }
}

/** Dernière visite de l'app d'abord, jamais venus à la fin ; à égalité (et pour `signup`), l'ordre d'inscription de l'API reste. */
export function sortMembers<T extends Pick<Filterable, 'activity'>>(items: T[], sort: MemberSort): T[] {
  if (sort === 'signup') return items
  const at = (m: T) => Date.parse(appActivity(m.activity)?.last_seen_at ?? '') || 0
  return [...items].sort((a, b) => at(b) - at(a))
}

/** Intensité d'une case du calendrier (0 = rien, 3 = au moins 25 min). */
export function level(seconds: number, active: boolean): 0 | 1 | 2 | 3 {
  if (seconds >= 25 * 60) return 3
  if (seconds >= 10 * 60) return 2
  return seconds > 0 || active ? 1 : 0
}

/** Regroupe le fil par jour local, du plus récent au plus ancien ; l'ordre reçu (récent d'abord) est gardé. */
export function byDay<T extends { at: string }>(items: T[], dayOf: (iso: string) => string): { day: string; items: T[] }[] {
  const out: { day: string; items: T[] }[] = []
  for (const it of items) {
    const d = dayOf(it.at)
    if (out.at(-1)?.day !== d) out.push({ day: d, items: [] })
    out.at(-1)!.items.push(it)
  }
  return out
}

const SCREENS = ['home', 'library', 'community', 'create', 'play', 'game', 'song', 'compose', 'inbox', 'me', 'profile', 'pro',
  'progress', 'saved', 'settings', 'onboarding', 'welcome', 'signin', 'u', 'send', 'invite', 'shared', 'feedback'] as const
export type ScreenBase = typeof SCREENS[number]

/** Écran connu par son premier segment (`play/[id]` → `play`), sinon null : le nom brut est affiché. */
export const screenBase = (name: string): ScreenBase | null =>
  (SCREENS as readonly string[]).includes(name.split('/')[0]) ? name.split('/')[0] as ScreenBase : null

const AVATAR = ['#38BDF8', '#FBBF24', '#A78BFA', '#FB7185']
export const avatarColor = (id: number) => AVATAR[id % AVATAR.length]
