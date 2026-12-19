import { useCallback, useEffect, useRef, useState } from 'react'
import { listenMidi } from '../../modules/midi-input'
import { listenMic } from './mic'
import { WaitMode, type Heard, type Target } from './wait'

const AHEAD = 0.015
const TICK_MS = 25

interface Options {
  enabled: boolean
  targets: Target[]
  playing: boolean
  songTime: () => number
  pause: () => void
  resume: (t: number) => void
}

export type WaitStatus = 'off' | 'starting' | 'on' | 'denied' | 'failed'

/** Mode attente branché sur le lecteur : arrêt juste avant chaque note de l'élève, reprise quand le micro l'entend. */
export function useWaitMode({ enabled, targets, playing, songTime, pause, resume }: Options) {
  const mode = useRef(new WaitMode(targets))
  const [waiting, setWaiting] = useState<Target | null>(null)
  const [status, setStatus] = useState<WaitStatus>('off')
  const [right, setRight] = useState(0)
  const [keyboards, setKeyboards] = useState(0)
  const waitingRef = useRef<Target | null>(null)
  const resuming = useRef(false)
  const live = useRef({ songTime, pause, resume })
  live.current = { songTime, pause, resume }

  useEffect(() => { mode.current = new WaitMode(targets); setRight(0) }, [targets])

  const heard = useCallback((h: Heard) => {
    const w = waitingRef.current
    if (!w || !mode.current.hear(h)) return
    waitingRef.current = null
    setWaiting(null)
    setRight(mode.current.right)
    resuming.current = true
    live.current.resume(w.t)
  }, [])

  useEffect(() => {
    if (!enabled) { setStatus('off'); return }
    let stop: (() => void) | null = null
    let alive = true
    setStatus('starting')
    const stopMidi = listenMidi(note => heard({ pitch: note, exact: true }), setKeyboards)
    listenMic(heard).then(s => {
      if (!alive) { if (typeof s === 'function') s(); return }
      if (s === 'denied') setStatus('denied')
      else { stop = s; setStatus('on') }
    }, () => { if (alive) setStatus('failed') })
    return () => { alive = false; stop?.(); stopMidi(); waitingRef.current = null; setWaiting(null) }
  }, [enabled, heard])

  useEffect(() => {
    if (status !== 'on' || !playing) return
    const timer = setInterval(() => {
      const next = mode.current.next
      if (!next || waitingRef.current || live.current.songTime() < next.t - AHEAD) return
      waitingRef.current = next
      setWaiting(next)
      live.current.pause()
    }, TICK_MS)
    return () => clearInterval(timer)
  }, [status, playing])

  /** À appeler à chaque départ du lecteur : un départ ailleurs que sur la note attendue repart de la suivante. */
  const seek = useCallback((t: number) => {
    if (resuming.current) { resuming.current = false; return }
    waitingRef.current = null
    setWaiting(null)
    mode.current.seek(t)
  }, [])

  return { status, waiting, right, total: targets.length, keyboards, seek, heard }
}
