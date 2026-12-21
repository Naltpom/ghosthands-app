export type EventName = 'app_open' | 'signup' | 'onboarding_done' | 'offer_view' | 'purchase' | 'play_start' |
  'play_end' | 'game_start' | 'game_end' | 'share' | 'challenge_sent' | 'referral_sent' | 'calibrated' | 'screen'

/** `song` : `s<id>` (catalogue) ou `p<id>` (publication) ; `detail` : mode, écran, tempo… ; `value` : score, secondes. */
export interface EventDetail { song?: string; detail?: string; value?: number }
export interface TrackedEvent extends EventDetail { name: EventName; at: string }

/** Nom d'écran sans identifiant ni groupe de routes (`(tabs)/library` → `library`, `play/[id]` tel quel) ; les écrans
 * admin ne sont pas suivis. */
export function screenName(segments: string[]): string | null {
  if (segments[0] === '(admin)') return null
  return segments.filter(s => !s.startsWith('(')).join('/').slice(0, 48) || 'home'
}

export const songKey = (kind: 'sheet' | 'post', id: number | string) => `${kind === 'post' ? 'p' : 's'}${id}`

/** Morceaux privés (les siens, partagés par lien) : pas de clé, ils ne sont pas nommés dans le suivi. */
export const playSong = (id: string, source?: string) =>
  source === 'community' ? songKey('post', id) : source ? undefined : songKey('sheet', id)
export interface Crash { message: string; stack: string; fatal: boolean }

export const MAX_EVENTS = 50
export const MAX_CRASHES = 5
const MAX_STACK = 20000

/** Ce qui part au prochain envoi, et ce qui reste pour le suivant (l'API refuse plus de 50 événements). */
export function take<T>(items: T[], max: number): [T[], T[]] {
  return [items.slice(0, max), items.slice(max)]
}

export function crashOf(error: unknown, fatal: boolean): Crash {
  const e = error instanceof Error ? error : new Error(String(error))
  return { message: `${e.name}: ${e.message}`.slice(0, 2000), stack: (e.stack || '').slice(0, MAX_STACK), fatal }
}

/** Les plantages en attente gardent les plus récents : un plantage en boucle ne remplit pas le téléphone. */
export function keepCrashes(pending: Crash[], next: Crash): Crash[] {
  return [...pending, next].slice(-MAX_CRASHES)
}
