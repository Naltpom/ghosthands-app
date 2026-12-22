import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useMemo, useState } from 'react'
import { resolveLang, translator, type Lang, type Translate } from './i18n'
import { DEFAULT_PREFS, parsePrefs, type Prefs } from './prefs'

const KEY = 'gh.prefs'
const DEVICE_LOCALE = (() => { try { return Intl.DateTimeFormat().resolvedOptions().locale } catch { return 'en' } })()
let cache: Prefs | null = null
const listeners = new Set<(p: Prefs) => void>()

function publish(next: Prefs): Prefs {
  cache = next
  listeners.forEach(l => l(next))
  return next
}

/** Prévenu avant que les écrans se redessinent : sert à ce qui se lit hors de React. */
export function onPrefs(listener: (p: Prefs) => void): void {
  listeners.add(listener)
}

export async function loadPrefs(): Promise<Prefs> {
  if (cache) return cache
  const raw = await AsyncStorage.getItem(KEY).catch(() => null)
  return cache ?? publish(parsePrefs(raw))
}

export function savePrefs(patch: Partial<Prefs>): void {
  const next = publish({ ...(cache ?? DEFAULT_PREFS), ...patch })
  void AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {})
}

export function usePrefs(): Prefs {
  const [prefs, setPrefs] = useState<Prefs>(cache ?? DEFAULT_PREFS)
  useEffect(() => {
    listeners.add(setPrefs)
    void loadPrefs().then(setPrefs)
    return () => { listeners.delete(setPrefs) }
  }, [])
  return prefs
}

export const currentLang = (): Lang => resolveLang((cache ?? DEFAULT_PREFS).lang, DEVICE_LOCALE)

/** Textes dans la langue choisie (celle du téléphone par défaut) ; l'écran se redessine quand elle change. */
export function useT(): { t: Translate; lang: Lang } {
  const lang = resolveLang(usePrefs().lang, DEVICE_LOCALE)
  return useMemo(() => ({ t: translator(lang), lang }), [lang])
}
