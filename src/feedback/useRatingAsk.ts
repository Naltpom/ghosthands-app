import { router, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { momentShown } from '../home/logic'
import { launchQuiet } from '../lib/launch'
import { useSession } from '../lib/session'
import type { Progress } from '../progress/api'
import { ratingDue } from './api'

let checked = false

/** Demande de notes, sur l'accueil : vérifiée une fois par lancement pour un compte déjà connecté, et jamais avec une
 * autre feuille (accueil guidé, fenêtre du store, moment fort). */
export function useRatingAsk(progress: Progress | null) {
  const { user, ready } = useSession()
  const [due, setDue] = useState(false)

  useEffect(() => {
    if (!ready || checked) return
    checked = true
    if (user) Promise.all([ratingDue(), launchQuiet()]).then(([ask, quiet]) => setDue(ask && quiet), () => {})
  }, [ready, user])

  useFocusEffect(useCallback(() => {
    if (!due || !progress) return
    setDue(false)
    if (!progress.moment && !momentShown()) router.push('/feedback/rate')
  }, [due, progress]))
}
