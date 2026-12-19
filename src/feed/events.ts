import { AppState } from 'react-native'
import { install } from '../telemetry'
import { sendEvents } from './api'
import type { FeedAction } from './types'

const FLUSH_MS = 10_000
const BATCH = 100
const KEEP = 400

let queue: { item: string; action: FeedAction; ms: number }[] = []
let sending = false
let started = false

/** Gestes du feed envoyés par lots : ils nourrissent le classement « Pour toi », un envoi raté est retenté. */
export function feedEvent(item: string, action: FeedAction, ms = 0): void {
  start()
  queue.push({ item, action, ms: Math.max(0, Math.round(ms)) })
  if (queue.length >= BATCH) void flushFeed()
}

export async function flushFeed(): Promise<void> {
  if (sending || !queue.length) return
  sending = true
  const sent = queue.slice(0, BATCH)
  queue = queue.slice(BATCH)
  try {
    await sendEvents(await install(), sent)
  } catch {
    queue = [...sent, ...queue].slice(-KEEP)
  } finally {
    sending = false
  }
}

function start() {
  if (started) return
  started = true
  setInterval(() => { void flushFeed() }, FLUSH_MS)
  AppState.addEventListener('change', s => { if (s !== 'active') void flushFeed() })
}
