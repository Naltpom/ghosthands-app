export interface Activity { app: string; platform: string; last_seen_at: string }

const ONLINE_MS = 15 * 60_000
const MIN = 60_000

export const APP_NAMES: Record<string, string> = { ghosthands: 'Ghost Hands', music: 'Music', cm: 'CM', chapote: 'Chapote' }
export const PLATFORM_NAMES: Record<string, string> = { web: 'Web', ios: 'iPhone', android: 'Android', mobile: 'App' }

export type Seen = { kind: 'online' } | { kind: 'minutes' | 'hours' | 'days'; n: number } | { kind: 'date'; iso: string }

/** En ligne sous 15 min (l'app note son activité toutes les 5 min, le web toutes les 10), puis « il y a … » jusqu'à une
 * semaine, puis la date. Calcul à la main : Hermes n'a pas Intl.RelativeTimeFormat partout. */
export function seen(iso: string, now: number): Seen {
  const ms = Math.max(0, now - Date.parse(iso))
  if (ms < ONLINE_MS) return { kind: 'online' }
  if (ms < 60 * MIN) return { kind: 'minutes', n: Math.floor(ms / MIN) }
  if (ms < 24 * 60 * MIN) return { kind: 'hours', n: Math.floor(ms / (60 * MIN)) }
  if (ms < 7 * 24 * 60 * MIN) return { kind: 'days', n: Math.floor(ms / (24 * 60 * MIN)) }
  return { kind: 'date', iso }
}

/** Dernière activité dans l'app mobile (liste triée du plus récent au plus ancien par l'API). */
export const appActivity = (activity: Activity[]) => activity.find(a => a.app === 'ghosthands' && a.platform !== 'web')

/** « 0.2.0+31 » (version à la dernière ouverture de l'app) → « 0.2.0 (31) ». */
export function appVersion(v: string | undefined): string | null {
  if (!v) return null
  const [name, build] = v.split('+')
  return build && build !== '0' ? `${name} (${build})` : name
}

export const usesMobileApp = (activity: Activity[]) => !!appActivity(activity)

export const isOnline = (a: Activity | undefined, now: number) => !!a && seen(a.last_seen_at, now).kind === 'online'

export const displayName = (p: { handle: string | null; name: string; email?: string }) =>
  p.handle ? `@${p.handle}` : p.name || p.email || ''
