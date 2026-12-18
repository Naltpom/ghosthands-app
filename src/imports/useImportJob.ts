import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { getImport, listImports, type ScoreImport } from './api'

const POLL_MS = 4000

/**
 * Suit l'import en cours (repris s'il en reste un en attente) jusqu'à ouvrir la composition dans l'éditeur ;
 * un échec rend son code d'erreur et libère l'écran.
 */
export function useImportJob(onFail: (error: string) => void) {
  const [job, setJob] = useState<ScoreImport | null>(null)
  const alive = useRef(true)
  const fail = useRef(onFail)
  fail.current = onFail

  useEffect(() => () => { alive.current = false }, [])
  useEffect(() => {
    listImports().then(list => {
      const open = list.find(j => j.status === 'queued' || j.status === 'running')
      if (open && alive.current) setJob(open)
    }, () => {})
  }, [])

  useEffect(() => {
    if (!job || job.status === 'done' || job.status === 'failed') return
    const timer = setTimeout(() => { getImport(job.id).then(j => { if (alive.current) setJob(j) }, () => {}) }, POLL_MS)
    return () => clearTimeout(timer)
  }, [job])

  useEffect(() => {
    if (job?.status === 'done' && job.composition_id) router.replace(`/compose/${job.composition_id}`)
    if (job?.status === 'failed') {
      fail.current(job.error ?? '')
      setJob(null)
    }
  }, [job])

  return [job, setJob] as const
}
