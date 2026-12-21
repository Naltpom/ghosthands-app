/** Ce qu'une pub récompensée offre : un morceau du catalogue entier 24 h ou une partie d'un mode abonné. L'API ne
 * crédite que le rappel signé de Google, qui porte ce texte. */
export type Reward = { kind: 'song'; sheetId: number } | { kind: 'run' }

export const customData = (r: Reward): string => (r.kind === 'song' ? `song:${r.sheetId}` : 'run')

/** Le rappel de Google arrive à l'API quelques secondes après la fin de la pub : on relit jusqu'à le voir. */
export async function waitFor<T>(read: () => Promise<T | null>, tries = 8, delayMs = 1500,
                                 sleep = (ms: number) => new Promise(r => setTimeout(r, ms))): Promise<T | null> {
  for (let i = 0; i < tries; i++) {
    const out = await read().catch(() => null)
    if (out !== null) return out
    if (i < tries - 1) await sleep(delayMs)
  }
  return null
}
