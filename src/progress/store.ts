import { useSyncExternalStore } from 'react'
import { getProgress, sendPractice, type Progress } from './api'
import type { Practice } from './meter'

let current: Progress | null = null
const listeners = new Set<() => void>()

function set(next: Progress | null) {
  current = next
  for (const l of listeners) l()
}

/** Progression et récompenses du compte, partagées par l'accueil, Moi, les récompenses et l'avatar. */
export function useProgress(): Progress | null {
  return useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l) } }, () => current)
}

let pending: Promise<void> | null = null
let gen = 0

/** Une seule requête à la fois, quel que soit le nombre d'écrans qui la demandent ; une réponse arrivée après une
 * déconnexion est ignorée. */
export function refreshProgress(): Promise<void> {
  const g = gen
  pending ??= getProgress().then(p => { if (g === gen) set(p) }, () => {}).finally(() => { if (g === gen) pending = null })
  return pending
}
/** Envoie une séance puis relit la progression : une lecture partie avant l'envoi rendrait la série d'avant. */
export function recordPractice(p: Practice, sheetId?: number): void {
  void sendPractice(p, sheetId)?.then(() => {
    gen++
    pending = null
    void refreshProgress()
  }, () => {})
}
export const patchProgress = (patch: Partial<Progress>) => { if (current) set({ ...current, ...patch }) }
export const clearProgress = () => { gen++; pending = null; set(null) }
