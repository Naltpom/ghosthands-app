import AsyncStorage from '@react-native-async-storage/async-storage'
import { lowerIsBetter, parseBests, type Bests, type Level } from './model'

const KEY = 'gh.game.bests'

export async function loadBests(): Promise<Bests> {
  return parseBests(await AsyncStorage.getItem(KEY).catch(() => null))
}

/** Garde le score s'il bat le record du morceau dans ce mode (le plus bas au speedrun) ; vrai si c'est un nouveau record. */
export async function saveBest(id: number, level: Level, score: number, stars: number): Promise<boolean> {
  const bests = await loadBests()
  const key = `${id}:${level}`
  const old = bests[key]?.score
  if (old !== undefined && (lowerIsBetter(level) ? old <= score : old >= score)) return false
  bests[key] = { score, stars }
  await AsyncStorage.setItem(KEY, JSON.stringify(bests)).catch(() => {})
  return true
}

const TRIAL_KEY = 'gh.game.hardTrial'
const localDay = () => new Date().toLocaleDateString('en-CA')

/** Partie gratuite du jour en Difficile (sans abonnement), comptée sur le téléphone. */
export async function hardTrialLeft(): Promise<boolean> {
  return (await AsyncStorage.getItem(TRIAL_KEY).catch(() => null)) !== localDay()
}

export async function spendHardTrial(): Promise<void> {
  await AsyncStorage.setItem(TRIAL_KEY, localDay()).catch(() => {})
}
