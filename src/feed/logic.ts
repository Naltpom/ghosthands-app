import type { FeedAction, FeedCard, FeedTab } from './types.ts'

export const SKIP_MS = 2000
export const CARD_SECONDS = 30
export const MAX_SKIP = 300

/** Cartes déjà chargées, envoyées pour ne pas les recevoir deux fois ; les plus récentes d'abord si la liste déborde. */
export function skipParam(cards: Pick<FeedCard, 'key'>[]): string {
  return cards.slice(-MAX_SKIP).map(c => c.key).join(',')
}

export function feedQuery(tab: FeedTab, cards: Pick<FeedCard, 'key'>[], installId: string, instruments: string[] = [], level?: number | null): string {
  const params: Record<string, string> = { tab, install_id: installId }
  const skip = skipParam(cards)
  if (skip) params.skip = skip
  if (tab === 'foryou' && instruments.length) params.instrument = instruments.join(',')
  if (tab === 'foryou' && level) params.level = String(level)
  return Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')
}

export function mergeCards(prev: FeedCard[], next: FeedCard[]): FeedCard[] {
  const seen = new Set(prev.map(c => c.key))
  return [...prev, ...next.filter(c => !seen.has(c.key))]
}

/** Geste « vue » envoyé en quittant une carte : un passage de moins de 2 s est un rejet. */
export function viewAction(ms: number): { action: FeedAction; ms: number } {
  return { action: 'view', ms: Math.max(0, Math.round(ms)) }
}

export function withLike(card: FeedCard, liked: boolean): FeedCard {
  if (card.liked === liked) return card
  return { ...card, liked, likes: Math.max(0, card.likes + (liked ? 1 : -1)) }
}

export function compactCount(n: number): string {
  if (n < 1000) return String(n)
  if (n < 10_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`
  if (n < 1_000_000) return `${Math.round(n / 1000)}k`
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
}

/** Index de la carte visible d'après le défilement : la plus proche, bornée à la liste. */
export function pageIndex(offset: number, height: number, count: number): number {
  if (height <= 0 || count <= 0) return 0
  return Math.max(0, Math.min(count - 1, Math.round(offset / height)))
}

/** Les cartes montées autour de la carte visible : la précédente, elle, la suivante. */
export function isMounted(index: number, active: number): boolean {
  return Math.abs(index - active) <= 1
}

/** Cartes dont le décor est prêt d'avance, au-dessus et en dessous de celle à l'écran. */
export const DECOR_BEHIND = 1
export const DECOR_AHEAD = 2

export const PRELOAD_FROM_END = 3
