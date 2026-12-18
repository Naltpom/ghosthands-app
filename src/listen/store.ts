import { useFocusEffect } from 'expo-router'
import { useCallback, useSyncExternalStore } from 'react'
import type { Engine } from './engine'

export type ListenStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error'

export interface ListenState {
  key: string | null
  status: ListenStatus
  position: number
  start: number
  end: number
}

/** Ce qu'une écoute joue : le moteur et la fenêtre (aperçu de carte, ou tout le morceau). */
export interface Take { engine: Engine; from: number; to?: number }

const IDLE: ListenState = { key: null, status: 'idle', position: 0, start: 0, end: 0 }
const TICK_MS = 250

let state = IDLE
let engine: Engine | null = null
let timer: ReturnType<typeof setInterval> | null = null
let run = 0
const listeners = new Set<() => void>()

function set(patch: Partial<ListenState>) {
  state = { ...state, ...patch }
  listeners.forEach(l => l())
}

function stopTimer() {
  if (timer) clearInterval(timer)
  timer = null
}

function tick() {
  if (!engine || state.status !== 'playing') return
  const position = engine.position()
  if (position >= state.end - 0.05) {
    engine.pause()
    stopTimer()
    set({ status: 'paused', position: state.start })
    return
  }
  set({ position })
}

function startAt(from: number) {
  if (!engine) return
  engine.play(from, state.end)
  set({ status: 'playing', position: from })
  stopTimer()
  timer = setInterval(tick, TICK_MS)
}

/** Une seule écoute à la fois dans l'app : en lancer une autre arrête la précédente. */
export function stop(): void {
  run++
  stopTimer()
  engine?.release()
  engine = null
  set(IDLE)
}

export async function toggle(key: string, make: () => Promise<Take>): Promise<void> {
  if (state.key === key && engine) {
    if (state.status === 'playing') {
      engine.pause()
      stopTimer()
      set({ status: 'paused' })
    } else if (state.status === 'paused') {
      startAt(state.position)
    }
    return
  }
  stop()
  const mine = run
  set({ key, status: 'loading' })
  try {
    const take = await make()
    await take.engine.load()
    if (mine !== run) { take.engine.release(); return }
    engine = take.engine
    const end = take.to ?? engine.duration()
    set({ start: take.from, end })
    startAt(take.from)
  } catch {
    if (mine === run) set({ status: 'error' })
  }
}

export function seek(key: string, t: number): void {
  if (state.key !== key || !engine) return
  const at = Math.max(state.start, Math.min(t, state.end - 0.1))
  if (state.status === 'playing') startAt(at)
  else set({ position: at })
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => { listeners.delete(l) }
}

/** État de l'écoute vu par un bouton : celui de son morceau, ou repos. */
export function useListen(key: string): ListenState {
  const s = useSyncExternalStore(subscribe, () => state)
  return s.key === key ? s : IDLE
}

/** Quitter l'écran (lecteur, autre onglet, retour) coupe le son. */
export function useStopOnBlur(): void {
  useFocusEffect(useCallback(() => stop, []))
}
