import { usePathname } from 'expo-router'
import { useEffect, useState } from 'react'
import { useSession } from '../lib/session'
import { inbox, listFriends } from './api'

/** Messages non lus, demandes de message et demandes d'ami ; recompté à chaque changement d'écran. */
export function useInboxCount(): number {
  const { user } = useSession()
  const path = usePathname()
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!user) { setCount(0); return }
    let live = true
    Promise.all([inbox(), listFriends()])
      .then(([b, f]) => { if (live) setCount(b.unread + b.requests + f.incoming.length) }, () => {})
    return () => { live = false }
  }, [user, path])

  return count
}
