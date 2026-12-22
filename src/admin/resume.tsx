import AsyncStorage from '@react-native-async-storage/async-storage'
import { router, type Href } from 'expo-router'
import { useEffect, useRef } from 'react'
import { useSession } from '../lib/session'

const KEY = 'gh.adminMode'

let wanted: Href | null = null
let openWanted: (() => boolean) | null = null

export const rememberAdminMode = (on: boolean) => void AsyncStorage.setItem(KEY, on ? '1' : '0').catch(() => {})

/** Ouvre un écran admin, tout de suite ou dès que l'API a reconnu l'admin (app lancée par une notification). */
export function openAdmin(href: Href): void {
  wanted = href
  openWanted?.()
}

/** L'app rouvre le mode admin si un admin l'a quittée dedans. */
export function AdminResume() {
  const { ready, admin } = useSession()
  const done = useRef(false)
  useEffect(() => {
    if (!ready || !admin) return
    openWanted = () => {
      if (!wanted) return false
      router.push(wanted)
      wanted = null
      return true
    }
    if (openWanted()) done.current = true
    if (!done.current) {
      done.current = true
      AsyncStorage.getItem(KEY).then(v => { if (v === '1') router.push('/(admin)/reports') }, () => {})
    }
    return () => { openWanted = null }
  }, [ready, admin])
  return null
}
