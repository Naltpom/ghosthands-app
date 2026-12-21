import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ActionSheetIOS, Alert, AppState } from 'react-native'
import { ApiError, call, hasSession, onPlanRefused, signOut as apiSignOut, type Entitlement, type User } from './api'
import { appleAvailable, signInWithApple } from './apple'
import { signIn as browserSignIn } from './auth'
import { googleAvailable, signInWithGoogle } from './google'
import { askEmail } from './email'
import { askCode, type SecondFactor } from './twofa'
import { translator } from './i18n'
import type { Offer } from './offer'
import { currentLang } from './usePrefs'
import { clearMisses } from '../progress/misses'
import { track } from '../telemetry'

export type SignInMethod = 'apple' | 'google' | 'email'

interface SessionValue {
  user: User | null
  entitlement: Entitlement
  /** Offre personnelle en cours (48 h), ou null. */
  offer: Offer | null
  /** Admin de music : le mode admin est proposé dans les réglages. */
  admin: boolean
  dismissOffer: () => Promise<void>
  ready: boolean
  reload: () => Promise<void>
  signIn: (method?: SignInMethod) => Promise<boolean>
  signOut: () => Promise<void>
}

const NONE: Entitlement = { pro: false, source: null, expires_at: null }
const POLL_MS = 5 * 60 * 1000
const REFUSED_GAP_MS = 10 * 1000

/** Apple (iPhone), Google et e-mail, tous dans l'app. */
async function pickMethod(): Promise<SignInMethod | null> {
  const t = translator(currentLang())
  if (await appleAvailable()) {
    const methods: SignInMethod[] = googleAvailable ? ['apple', 'google', 'email'] : ['apple', 'email']
    const labels = methods.map(m => t(`auth.${m}`))
    return new Promise(resolve => ActionSheetIOS.showActionSheetWithOptions(
      { options: [...labels, t('common.cancel')], cancelButtonIndex: labels.length },
      i => resolve(methods[i] ?? null)))
  }
  if (!googleAvailable) return 'email'
  return new Promise(resolve => Alert.alert(t('common.signIn'), undefined, [
    { text: t('common.cancel'), style: 'cancel', onPress: () => resolve(null) },
    { text: t('auth.email'), onPress: () => resolve('email') },
    { text: t('auth.google'), onPress: () => resolve('google') },
  ], { cancelable: true, onDismiss: () => resolve(null) }))
}

async function signInBy(method: SignInMethod): Promise<User | null> {
  let result: User | SecondFactor | null
  try {
    result = await (method === 'email' ? askEmail() : method === 'google' ? signInWithGoogle() : signInWithApple())
  } catch (e) {
    if (e instanceof ApiError && e.message === 'account_blocked') {
      Alert.alert(translator(currentLang())('email.blocked'))
      return null
    }
    if (method !== 'google') throw e
    // Sans message, un refus de Google (client OAuth Android absent, Play Services) ressemblerait à un bouton mort.
    const t = translator(currentLang())
    Alert.alert(t('auth.googleFailed'), (e as Error).message)
    return null
  }
  // Compte protégé seulement par clé d'accès : seule la page de connexion du site sait la vérifier.
  if (result === 'web') return browserSignIn()
  if (result && 'challenge' in result) return askCode(result.challenge)
  return result
}

const SessionContext = createContext<SessionValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [entitlement, setEntitlement] = useState<Entitlement>(NONE)
  const [offer, setOffer] = useState<Offer | null>(null)
  const [admin, setAdmin] = useState(false)
  const [ready, setReady] = useState(false)

  const clear = useCallback(() => { setUser(null); setEntitlement(NONE); setOffer(null); setAdmin(false); clearMisses() }, [])

  // Sans réseau, l'état connu est gardé : seule une session refusée (401) déconnecte.
  const reload = useCallback(async () => {
    try {
      if (!(await hasSession())) { clear(); return }
      const me = await call<{ user: User; entitlement: Entitlement; offer?: Offer | null; admin?: boolean }>('/api/music/app/me')
      setUser(me.user)
      setEntitlement(me.entitlement)
      setOffer(me.offer ?? null)
      setAdmin(me.admin === true)
    } catch (e) {
      if ((e instanceof ApiError && e.status === 401) || !(await hasSession())) clear()
    } finally {
      setReady(true)
    }
  }, [clear])

  useEffect(() => { void reload() }, [reload])

  // L'abonnement suit le serveur sans relancer l'app : au retour au premier plan, régulièrement, et dès qu'un appel
  // est refusé faute d'abonnement ; une notification silencieuse appelle aussi `reload` (PushBridge).
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null
    const watch = (active: boolean) => {
      if (timer) clearInterval(timer)
      timer = active ? setInterval(() => void reload(), POLL_MS) : null
    }
    watch(AppState.currentState === 'active')
    const sub = AppState.addEventListener('change', state => {
      watch(state === 'active')
      if (state === 'active') void reload()
    })
    let last = 0
    const off = onPlanRefused(() => {
      if (Date.now() - last < REFUSED_GAP_MS) return
      last = Date.now()
      void reload()
    })
    return () => { sub.remove(); off(); if (timer) clearInterval(timer) }
  }, [reload])

  const value = useMemo<SessionValue>(() => ({
    user, entitlement, offer, admin, ready, reload,
    dismissOffer: async () => {
      setOffer(o => o && { ...o, dismissed: true })
      await call('/api/music/app/offer/dismiss', { method: 'POST' }).catch(() => {})
    },
    signIn: async method => {
      const how = method ?? await pickMethod()
      const signed = how && await signInBy(how)
      if (signed) { track('signup'); await reload() }
      return !!signed
    },
    signOut: async () => { await apiSignOut(); clear() },
  }), [user, entitlement, offer, admin, ready, reload, clear])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext)
  if (!value) throw new Error('SessionProvider missing')
  return value
}
