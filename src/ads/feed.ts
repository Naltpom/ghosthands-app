/** Pubs natives du fil : la place vient de l'API (aucune pour un abonné). Une pub n'entre dans la liste qu'une fois
 * chargée et seulement plus bas que la carte suivante, pour ne jamais décaler ce qu'on regarde. */
export interface FeedAdPlan { first: number; every: number; test: boolean; android: string | null; ios: string | null }
export interface AdSlot { key: string; ad: number }

export const isAdSlot = (x: { key: string }): x is AdSlot => 'ad' in x

/** Première place pas encore tentée. */
export function nextSlot(tried: ReadonlySet<number>): number {
  let n = 0
  while (tried.has(n)) n++
  return n
}

/** Rang dans la liste affichée de la place `n` : après `first + n * every` cartes et les pubs montrées avant elle. */
export function slotIndex(plan: FeedAdPlan, n: number, shown: ReadonlySet<number>): number {
  let before = 0
  for (const s of shown) if (s < n) before++
  return plan.first + n * plan.every + before
}

export function withAds<T extends { key: string }>(cards: T[], plan: FeedAdPlan | null, shown: ReadonlySet<number>): (T | AdSlot)[] {
  if (!plan || !shown.size) return cards
  const out: (T | AdSlot)[] = []
  cards.forEach((c, i) => {
    out.push(c)
    const after = i + 1 - plan.first
    if (after >= 0 && after % plan.every === 0 && shown.has(after / plan.every)) out.push({ key: `ad${after / plan.every}`, ad: after / plan.every })
  })
  return out
}
