import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useMemo, useState } from 'react'
import { resolveLang, translator, type Lang, type Translate } from './i18n'
import { DEFAULT_PREFS, parsePrefs, type Prefs } from './prefs'

const KEY = 'gh.prefs'
const DEVICE_LOCALE = (() => { try { return Intl.DateTimeFormat().resolvedOptions().locale } catch { return 'en' } })()
let cache: Prefs | null = null
const listeners = new Set<(p: Prefs) => void>()

export async function loadPrefs(): Promise<Prefs> {
  cache ??= parsePrefs(await AsyncStorage.getItem(KEY).catch(() => null))
  return cache
}

export function savePrefs(patch: Partial<Prefs>): void {
  cache = { ...(cache ?? DEFAULT_PREFS), ...patch }
  listeners.forEach(l => l(cache!))
  void AsyncStorage.setItem(KEY, JSON.stringify(cache)).catch(() => {})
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
