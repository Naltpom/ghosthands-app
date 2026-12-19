import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import { useSession } from '../lib/session'
import { sendPractice } from './api'
import { PracticeMeter } from './meter'

/** Compteur de pratique d'un écran : envoyé en quittant l'écran ou l'app, pour un compte connecté. */
export function useMeter(length: number, sheetId: number | undefined, position: () => number): PracticeMeter {
  const { user } = useSession()
  const meter = useRef(new PracticeMeter(length))
  const signedIn = useRef(!!user)
  signedIn.current = !!user
  const where = useRef(position)
  where.current = position

  useEffect(() => {
    const m = new PracticeMeter(length)
    meter.current = m
    const flush = () => { const p = m.take(where.current()); if (signedIn.current) sendPractice(p, sheetId) }
    const sub = AppState.addEventListener('change', s => { if (s !== 'active') flush() })
    return () => { sub.remove(); flush() }
  }, [length, sheetId])

  return meter.current
}
