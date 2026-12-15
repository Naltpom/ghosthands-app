import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useState } from 'react'
import { DEFAULT_PREFS, parsePrefs, type Prefs } from './prefs'

const KEY = 'gh.prefs'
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
