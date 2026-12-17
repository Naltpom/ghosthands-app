import type { OfferKind } from './plans.ts'

export interface Offer { kind: OfferKind; tier: 'player' | 'creator'; ends_at: string; dismissed: boolean }

export type Left = { until: Date } | { hours: number } | { minutes: number }

const HOUR = 3_600_000

/** Temps restant affiché : la date et l'heure de fin au-delà de 24 h, puis les heures, puis les minutes de la dernière
 * heure ; jamais de secondes. null une fois l'offre finie. */
export function leftOf(endsAt: string, now: number): Left | null {
  const end = Date.parse(endsAt)
  const ms = end - now
  if (!(ms > 0)) return null
  if (ms > 24 * HOUR) return { until: new Date(end) }
  if (ms >= HOUR) return { hours: Math.floor(ms / HOUR) }
  return { minutes: Math.max(1, Math.ceil(ms / 60_000)) }
}

export const isLive = (offer: Offer | null, now: number): offer is Offer => !!offer && Date.parse(offer.ends_at) > now
