import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { call, hasSession, signOut as apiSignOut, type Entitlement, type User } from './api'
import * as WebBrowser from 'expo-web-browser'
import { signIn as browserSignIn } from './auth'
import { DELETE_ACCOUNT_URL } from './config'

interface SessionValue {
  user: User | null
  entitlement: Entitlement
  ready: boolean
  reload: () => Promise<void>
  signIn: () => Promise<boolean>
  signOut: () => Promise<void>
  deleteAccount: () => Promise<void>
}

const NONE: Entitlement = { pro: false, source: null, expires_at: null }
const SessionContext = createContext<SessionValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [entitlement, setEntitlement] = useState<Entitlement>(NONE)
  const [ready, setReady] = useState(false)

  const reload = useCallback(async () => {
    try {
      if (!(await hasSession())) { setUser(null); setEntitlement(NONE); return }
      const me = await call<{ user: User; entitlement: Entitlement }>('/api/music/app/me')
      setUser(me.user)
      setEntitlement(me.entitlement)
    } catch {
      setUser(null)
      setEntitlement(NONE)
    } finally {
      setReady(true)
    }
  }, [])

  useEffect(() => { void reload() }, [reload])

  const value = useMemo<SessionValue>(() => ({
    user, entitlement, ready, reload,
    signIn: async () => {
      const signed = await browserSignIn()
      if (signed) await reload()
      return !!signed
    },
    signOut: async () => { await apiSignOut(); setUser(null); setEntitlement(NONE) },
    // La suppression se confirme sur le site (mot de passe ou connexion Google récente) ; un compte fermé y refuse
    // ensuite le jeton de l'app, ce qui déconnecte au rechargement.
    deleteAccount: async () => {
      await WebBrowser.openBrowserAsync(DELETE_ACCOUNT_URL)
      await reload()
    },
  }), [user, entitlement, ready, reload])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext)
  if (!value) throw new Error('SessionProvider missing')
  return value
}
