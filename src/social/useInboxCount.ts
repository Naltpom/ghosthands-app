import { usePathname } from 'expo-router'
import { useEffect, useSyncExternalStore } from 'react'
import { useSession } from '../lib/session'
import { inbox, listFriends } from './api'

let count = 0
let pending: Promise<void> | null = null
let gen = 0
const listeners = new Set<() => void>()

function set(next: number) {
  if (next === count) return
  count = next
  for (const l of listeners) l()
}

function refresh() {
  const g = gen
  pending ??= Promise.all([inbox(), listFriends()])
    .then(([b, f]) => { if (g === gen) set(b.unread + b.requests + f.incoming.length) }, () => {})
    .finally(() => { if (g === gen) pending = null })
}

function reset() {
  gen++
  pending = null
  set(0)
}

/** Messages non lus, demandes de message et demandes d'ami, partagés par tous les boutons ; recompté à chaque
 * changement d'écran, une requête à la fois. */
export function useInboxCount(): number {
  const { user } = useSession()
  const path = usePathname()
  useEffect(() => { if (user) refresh(); else reset() }, [user, path])
  return useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l) } }, () => count)
}
