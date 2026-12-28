import { useEffect, useSyncExternalStore } from 'react'

let open = 0
const listeners = new Set<() => void>()
const add = (n: number) => { open += n; listeners.forEach(l => l()) }
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

/** Compte une feuille tant qu'elle est ouverte. */
export function useCountSheet(isOpen: boolean): void {
  useEffect(() => {
    if (!isOpen) return
    add(1)
    return () => add(-1)
  }, [isOpen])
}

/** Vrai quand une feuille est ouverte quelque part : une question ou un commentaire est en cours. */
export const useSheetOpen = () => useSyncExternalStore(subscribe, () => open > 0)
