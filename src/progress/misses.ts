import AsyncStorage from '@react-native-async-storage/async-storage'
import { addMiss, type Miss } from './passages'

const KEY = 'gh.misses'
let queue: Promise<unknown> = Promise.resolve()

export async function loadMisses(): Promise<Miss[]> {
  try {
    return JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]') as Miss[]
  } catch {
    return []
  }
}

/** Les écritures se suivent : deux fautes rapprochées ne s'écrasent pas. */
export function recordMiss(m: Omit<Miss, 'misses'>): void {
  queue = queue.then(async () => AsyncStorage.setItem(KEY, JSON.stringify(addMiss(await loadMisses(), m)))).catch(() => {})
}

export const clearMisses = () => { queue = queue.then(() => AsyncStorage.removeItem(KEY)).catch(() => {}) }
