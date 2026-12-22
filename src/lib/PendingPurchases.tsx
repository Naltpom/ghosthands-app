import { useEffect } from 'react'
import { AppState } from 'react-native'
import { confirmPending } from './billing'
import { useSession } from './session'

/** Confirme les achats restés en attente, à l'ouverture de l'app et à chaque retour au premier plan. */
export function PendingPurchases() {
  const { user, reload } = useSession()
  const id = user?.id
  useEffect(() => {
    if (id === undefined) return
    const check = () => { confirmPending().then(done => { if (done) void reload() }, () => {}) }
    check()
    const sub = AppState.addEventListener('change', state => { if (state === 'active') check() })
    return () => sub.remove()
  }, [id, reload])
  return null
}
