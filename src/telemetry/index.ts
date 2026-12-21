import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Application from 'expo-application'
import * as Crypto from 'expo-crypto'
import { AppState, Platform } from 'react-native'
import { call } from '../lib/api'
import { crashOf, keepCrashes, MAX_CRASHES, MAX_EVENTS, take, type Crash, type EventDetail, type EventName, type TrackedEvent } from './queue'

const INSTALL_KEY = 'gh.install'
const CRASH_KEY = 'gh.crashes'
const FLUSH_MS = 30_000

let events: TrackedEvent[] = []
let crashes: Crash[] = []
let installId: Promise<string> | null = null
let sending = false
let started = false

const version = () => `${Application.nativeApplicationVersion ?? '0'}+${Application.nativeBuildVersion ?? '0'}`

/** Identifiant de cette installation, gardé sur le téléphone. */
export function install(): Promise<string> {
  installId ??= AsyncStorage.getItem(INSTALL_KEY).then(async id => {
    if (id) return id
    const fresh = Crypto.randomUUID()
    await AsyncStorage.setItem(INSTALL_KEY, fresh)
    return fresh
  })
  return installId
}

export function track(name: EventName, detail?: EventDetail): void {
  events.push({ name, at: new Date().toISOString(), ...detail })
  if (events.length >= MAX_EVENTS) void flush()
}

export function reportError(error: unknown, fatal = false): void {
  crashes = keepCrashes(crashes, crashOf(error, fatal))
  void flush()
}

export async function flush(): Promise<void> {
  if (sending || (!events.length && !crashes.length)) return
  sending = true
  const [sentEvents, restEvents] = take(events, MAX_EVENTS)
  const [sentCrashes, restCrashes] = take(crashes, MAX_CRASHES)
  events = restEvents
  crashes = restCrashes
  try {
    await call('/api/music/app/telemetry', { method: 'POST', body: JSON.stringify({
      install_id: await install(), platform: Platform.OS === 'ios' ? 'ios' : 'android', version: version(),
      events: sentEvents, crashes: sentCrashes,
    }) })
  } catch {
    events = [...sentEvents, ...events].slice(-500)
    crashes = [...sentCrashes, ...crashes].slice(-MAX_CRASHES)
  } finally {
    sending = false
  }
}

/** Un plantage fatal est écrit sur le téléphone avant de laisser l'app se fermer, puis envoyé au lancement suivant. */
export function startTelemetry(): void {
  if (started) return
  started = true
  const previous = ErrorUtils.getGlobalHandler()
  ErrorUtils.setGlobalHandler((error, isFatal) => {
    const crash = crashOf(error, !!isFatal)
    if (!isFatal) { crashes = keepCrashes(crashes, crash); void flush(); previous(error, isFatal); return }
    AsyncStorage.getItem(CRASH_KEY)
      .then(saved => AsyncStorage.setItem(CRASH_KEY, JSON.stringify(keepCrashes(JSON.parse(saved || '[]'), crash))))
      .catch(() => {})
      .finally(() => previous(error, isFatal))
  })
  void AsyncStorage.getItem(CRASH_KEY).then(saved => {
    if (!saved) return
    void AsyncStorage.removeItem(CRASH_KEY)
    for (const c of JSON.parse(saved) as Crash[]) crashes = keepCrashes(crashes, c)
  }).catch(() => {}).finally(() => { track('app_open'); void flush() })
  setInterval(() => { void flush() }, FLUSH_MS)
  AppState.addEventListener('change', s => { if (s !== 'active') void flush() })
}
