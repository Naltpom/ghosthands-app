import { dayState, minutesLeft, weekday } from '../home/logic.ts'
import type { Translate } from '../lib/i18n.ts'
import type { Progress } from '../progress/api.ts'

/** Au-delà, sans ouvrir l'app, les widgets gardent le dernier jour calculé. */
export const DAYS_AHEAD = 14

/** Un jour tel que les widgets l'affichent. `week` : p(layed), f(rozen), t(oday) ou m(issed), aujourd'hui en dernier. */
interface WidgetDay {
  day: string; count: string; unit: string; title: string; status: string; done: boolean; lit: boolean
  open: string; week: string; letters: string[]
}

/** Lu par le Kotlin et le Swift de `modules/home-widgets` et `targets/widget` : un changement de forme se fait des trois côtés. */
export interface WidgetState {
  texts: { start: string; song: string; play: string }
  resume: { title: string; label: string; open: string } | null
  days: WidgetDay[]
}

type Input = Pick<Progress, 'streak' | 'streak_seconds' | 'today_seconds' | 'week' | 'frozen' | 'freezes' | 'songs'>

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Les prochains jours si rien n'est joué : un gel gardé couvre chaque jour manqué, comme sur le serveur, puis la série
 * est perdue. Les gels ne servent que s'il y en a assez pour tous les jours manqués. */
function daysAhead(p: Input, t: Translate, lang: string, open: string): WidgetDay[] {
  const today = p.week[p.week.length - 1]
  const played = today.seconds >= p.streak_seconds
  const lastCovered = played ? 0 : -1
  return Array.from({ length: DAYS_AHEAD }, (_, i) => {
    const missed = Math.max(0, i - 1 - lastCovered)
    const saved = p.streak > 0 && missed <= p.freezes
    const streak = saved ? p.streak : 0
    const done = i === 0 && played
    const frozen = saved ? [...p.frozen, ...Array.from({ length: missed }, (_, k) => addDays(today.day, lastCovered + 1 + k))] : p.frozen
    const week = Array.from({ length: 7 }, (_, k) => {
      const day = addDays(today.day, i - 6 + k)
      return { day, seconds: p.week.find(d => d.day === day)?.seconds ?? 0 }
    })
    return {
      day: addDays(today.day, i),
      count: String(streak),
      unit: t(streak === 1 ? 'widget.unitOne' : 'widget.unit'),
      title: streak === 1 ? t('home.day') : t('home.days', { n: streak }),
      status: done ? t('widget.done') : t('widget.todo', { min: minutesLeft(i ? { ...p, today_seconds: 0 } : p) }),
      done, lit: streak > 0,
      open: done ? '/progress' : open,
      week: week.map((d, k) => dayState({ streak_seconds: p.streak_seconds, frozen }, d, k === 6)[0]).join(''),
      letters: week.map(d => weekday(d.day, lang)),
    }
  })
}

export function widgetState(p: Input | null, t: Translate, lang: string): WidgetState {
  const last = p?.songs[0]
  const open = last ? `/play/${last.sheet_id}` : '/library'
  return {
    texts: { start: t('widget.start'), song: t('widget.song'), play: t('widget.play') },
    resume: p && { title: last?.title ?? t('widget.first'), label: t(last ? 'widget.resume' : 'widget.play'), open },
    days: p ? daysAhead(p, t, lang, open) : [],
  }
}
