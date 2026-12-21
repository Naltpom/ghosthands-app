import { useCallback, useRef, useState } from 'react'

/** Ignore les appuis tant que l'action précédente (une promesse) n'est pas finie. Le verrou est posé tout de suite :
 * deux appuis dans la même image ne partent pas deux fois, ce qu'un `disabled` posé par l'état ne garantit pas. */
export function useOnce() {
  const running = useRef(false)
  const [busy, setBusy] = useState(false)
  const once = useCallback(<A extends unknown[]>(fn: (...args: A) => unknown) => (...args: A) => {
    if (running.current) return
    const out = fn(...args)
    if (!(out instanceof Promise)) return
    running.current = true
    setBusy(true)
    out.catch(() => {}).finally(() => { running.current = false; setBusy(false) })
  }, [])
  return { busy, once }
}
