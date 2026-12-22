import type { Progress } from '../progress/api'

type DayState = 'played' | 'frozen' | 'today' | 'missed'

export function dayState(p: Pick<Progress, 'streak_seconds' | 'frozen'>, d: { day: string; seconds: number }, isToday: boolean): DayState {
  if (d.seconds >= p.streak_seconds) return 'played'
  if (p.frozen.includes(d.day)) return 'frozen'
  return isToday ? 'today' : 'missed'
}

/** Minutes à jouer aujourd'hui pour que la journée compte, 0 quand c'est fait. */
export const minutesLeft = (p: Pick<Progress, 'streak_seconds' | 'today_seconds'>) =>
  Math.ceil(Math.max(0, p.streak_seconds - p.today_seconds) / 60)

let lastShown: number | undefined

/** Un moment fort ne s'affiche qu'une fois par lancement de l'app, même si l'envoi « vu » échoue. */
export function takeMoment(id: number | undefined): boolean {
  if (id === undefined || id === lastShown) return false
  lastShown = id
  return true
}

/** Un moment fort s'est affiché depuis le lancement. */
export const momentShown = () => lastShown !== undefined

export const weekday = (iso: string, lang: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(lang, { weekday: 'narrow' })

export function newest<T extends { id: number }>(items: T[], n: number): T[] {
  return [...items].sort((a, b) => b.id - a.id).slice(0, n)
}
