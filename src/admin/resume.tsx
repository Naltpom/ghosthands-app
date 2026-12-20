import AsyncStorage from '@react-native-async-storage/async-storage'
import { router } from 'expo-router'
import { useEffect, useRef } from 'react'
import { useSession } from '../lib/session'

const KEY = 'gh.adminMode'

export const rememberAdminMode = (on: boolean) => void AsyncStorage.setItem(KEY, on ? '1' : '0').catch(() => {})

/** L'app rouvre le mode admin si un admin l'a quittée dedans. */
export function AdminResume() {
  const { ready, admin } = useSession()
  const done = useRef(false)
  useEffect(() => {
    if (!ready || !admin || done.current) return
    done.current = true
    AsyncStorage.getItem(KEY).then(v => { if (v === '1') router.push('/(admin)/reports') }, () => {})
  }, [ready, admin])
  return null
}
