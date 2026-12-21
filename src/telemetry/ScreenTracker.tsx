import { useSegments } from 'expo-router'
import { useEffect } from 'react'
import { track } from './index'
import { screenName } from './queue'

/** Note chaque écran ouvert, pour le suivi des bêta-testeurs dans l'admin. */
export function ScreenTracker() {
  const name = screenName(useSegments())
  useEffect(() => { if (name) track('screen', { detail: name }) }, [name])
  return null
}
