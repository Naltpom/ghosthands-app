import { useSegments } from 'expo-router'
import { useEffect } from 'react'
import { track } from './index'
import { screenName } from './queue'

const PASSING = ['settings', 'feedback']
let origin = 'home'

/** Dernier écran ouvert hors du chemin vers « Donner mon avis ». */
export const originScreen = () => origin

/** Note chaque écran ouvert, pour le suivi des bêta-testeurs dans l'admin. */
export function ScreenTracker() {
  const name = screenName(useSegments())
  useEffect(() => {
    if (!name) return
    track('screen', { detail: name })
    if (!PASSING.includes(name)) origin = name
  }, [name])
  return null
}
