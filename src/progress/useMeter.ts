import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import { useSession } from '../lib/session'
import { track } from '../telemetry'
import { PracticeMeter } from './meter'
import { recordPractice } from './store'

/** Compteur de pratique d'un écran : envoyé en quittant l'écran ou l'app, pour un compte connecté. */
export function useMeter(length: number, sheetId: number | undefined, position: () => number, song?: string): PracticeMeter {
  const { user } = useSession()
  const meter = useRef(new PracticeMeter(length))
  const signedIn = useRef(!!user)
  signedIn.current = !!user
  const where = useRef(position)
  where.current = position

  useEffect(() => {
    const m = new PracticeMeter(length)
    meter.current = m
    const flush = () => {
      const p = m.take(where.current())
      if (p.seconds > 0) track('play_end', { song, detail: String(p.tempo), value: p.seconds })
      if (signedIn.current) recordPractice(p, sheetId)
    }
    const sub = AppState.addEventListener('change', s => { if (s !== 'active') flush() })
    return () => { sub.remove(); flush() }
  }, [length, sheetId, song])

  return meter.current
}
