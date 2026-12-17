import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ActionSheetIOS, Alert } from 'react-native'
import { call, hasSession, signOut as apiSignOut, type Entitlement, type User } from './api'
import * as WebBrowser from 'expo-web-browser'
import { appleAvailable, signInWithApple } from './apple'
import { signIn as browserSignIn } from './auth'
import { googleAvailable, signInWithGoogle } from './google'
import { DELETE_ACCOUNT_URL } from './config'
import { translator } from './i18n'
import type { Offer } from './offer'
import { currentLang } from './usePrefs'

export type SignInMethod = 'apple' | 'google' | 'web'

interface SessionValue {
  user: User | null
  entitlement: Entitlement
  /** Offre personnelle en cours (48 h), ou null. */
  offer: Offer | null
  dismissOffer: () => Promise<void>
  ready: boolean
  reload: () => Promise<void>
  signIn: (method?: SignInMethod) => Promise<boolean>
  signOut: () => Promise<void>
  deleteAccount: () => Promise<void>
}

const NONE: Entitlement = { pro: false, source: null, expires_at: null }

/** Apple (iPhone) et Google natifs, proposés à égalité avec la page de connexion (e-mail). */
async function pickMethod(): Promise<SignInMethod | null> {
  const t = translator(currentLang())
  if (await appleAvailable()) {
    const methods: SignInMethod[] = googleAvailable ? ['apple', 'google', 'web'] : ['apple', 'web']
    const labels = googleAvailable ? [t('auth.apple'), t('auth.google'), t('auth.email')] : [t('auth.apple'), t('auth.other')]
    return new Promise(resolve => ActionSheetIOS.showActionSheetWithOptions(
      { options: [...labels, t('common.cancel')], cancelButtonIndex: labels.length },
      i => resolve(methods[i] ?? null)))
  }
  if (!googleAvailable) return 'web'
  return new Promise(resolve => Alert.alert(t('common.signIn'), undefined, [
    { text: t('common.cancel'), style: 'cancel', onPress: () => resolve(null) },
    { text: t('auth.email'), onPress: () => resolve('web') },
    { text: t('auth.google'), onPress: () => resolve('google') },
  ], { cancelable: true, onDismiss: () => resolve(null) }))
}

async function signInBy(method: SignInMethod): Promise<User | null> {
  if (method === 'web') return browserSignIn()
  let user: Awaited<ReturnType<typeof signInWithGoogle>>
  try {
    user = await (method === 'google' ? signInWithGoogle() : signInWithApple())
  } catch (e) {
    if (method !== 'google') throw e
    // Sans message, un refus de Google (client OAuth Android absent, Play Services) ressemblerait à un bouton mort.
    const t = translator(currentLang())
    Alert.alert(t('auth.googleFailed'), (e as Error).message)
    return null
  }
  return user === 'two_factor' ? browserSignIn() : user
}

const SessionContext = createContext<SessionValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [entitlement, setEntitlement] = useState<Entitlement>(NONE)
  const [offer, setOffer] = useState<Offer | null>(null)
  const [ready, setReady] = useState(false)

  const reload = useCallback(async () => {
    try {
      if (!(await hasSession())) { setUser(null); setEntitlement(NONE); setOffer(null); return }
      const me = await call<{ user: User; entitlement: Entitlement; offer?: Offer | null }>('/api/music/app/me')
      setUser(me.user)
      setEntitlement(me.entitlement)
      setOffer(me.offer ?? null)
    } catch {
      setUser(null)
      setEntitlement(NONE)
      setOffer(null)
    } finally {
      setReady(true)
    }
  }, [])

  useEffect(() => { void reload() }, [reload])

  const value = useMemo<SessionValue>(() => ({
    user, entitlement, offer, ready, reload,
    dismissOffer: async () => {
      setOffer(o => o && { ...o, dismissed: true })
      await call('/api/music/app/offer/dismiss', { method: 'POST' }).catch(() => {})
    },
    signIn: async method => {
      const how = method ?? await pickMethod()
      const signed = how && await signInBy(how)
      if (signed) await reload()
      return !!signed
    },
    signOut: async () => { await apiSignOut(); setUser(null); setEntitlement(NONE); setOffer(null) },
    // La suppression se confirme sur le site (mot de passe ou connexion Google récente) ; un compte fermé y refuse
    // ensuite le jeton de l'app, ce qui déconnecte au rechargement.
    deleteAccount: async () => {
      await WebBrowser.openBrowserAsync(DELETE_ACCOUNT_URL)
      await reload()
    },
  }), [user, entitlement, offer, ready, reload])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext)
  if (!value) throw new Error('SessionProvider missing')
  return value
}
