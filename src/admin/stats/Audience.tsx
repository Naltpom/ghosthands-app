import { Text } from 'react-native'
import { LOCALES } from '../../lib/i18n'
import { useT } from '../../lib/usePrefs'
import { duration, peak, percent, type Overview } from '../insights'
import { adminStyles, Kpis, Section } from '../ui'
import { Bars } from './Bars'
import { countryName } from './countries'
import { ChartTitle, ShareRow } from './rows'

const DAILY = [['perDay', 'users', 72], ['signupsPerDay', 'signups', 40], ['firstLoginsPerDay', 'first_logins', 40]] as const

export function Audience({ data }: { data: Overview }) {
  const { t } = useT()
  const { active } = data
  return (
    <>
      <Kpis items={[
        { label: t('admin.kpiToday'), value: `${data.active_today} / ${data.size}`, hint: t('admin.kpiTodayHint', { n: data.online }), ok: data.online > 0 },
        { label: t('admin.kpiActive', { n: data.days }), value: String(active), hint: t('admin.kpiActiveHint', { pct: percent(active, data.size) }) },
        { label: t('admin.kpiPractice'), value: duration(data.practice_seconds),
          hint: [t('admin.kpiPracticeHint'), active && t('admin.kpiPerActive', { v: duration(data.practice_seconds / active) })].filter(Boolean).join(' · ') },
        { label: t('admin.kpiGames'), value: String(data.games),
          hint: active ? t('admin.kpiPerActive', { v: Math.round(data.games / active) }) : undefined },
      ]} />
      <Section title={t('admin.daily')} hint={t('admin.daysShort', { n: data.days })}>
        {DAILY.map(([title, key, height]) => (
          <Daily key={key} title={t(`admin.${title}`)} height={height} days={data.by_day.map(d => ({ day: d.day, count: d[key] }))}
            total={key === 'users' ? undefined : t('admin.total', { n: data.by_day.reduce((sum, d) => sum + d[key], 0) })} />
        ))}
      </Section>
      {data.habits && <Habits habits={data.habits} />}
      {data.countries && <Countries data={data} countries={data.countries} />}
    </>
  )
}

function Daily({ title, total, days, height }: { title: string; total?: string; days: { day: string; count: number }[]; height: number }) {
  return (
    <>
      <ChartTitle title={title} hint={total} />
      <Bars height={height} hot={days.length - 1} bars={days.map(d => ({ key: d.day, label: d.day.slice(8), value: d.count }))} />
    </>
  )
}

function Habits({ habits }: { habits: NonNullable<Overview['habits']> }) {
  const { t, lang } = useT()
  if (!habits.days) return <Section title={t('admin.habits')}><Text style={adminStyles.meta}>{t('admin.habitsNone')}</Text></Section>
  const step = habits.slot_hours
  const slots = habits.slots.map((value, i) => ({ key: String(i), label: `${i * step}h`, value }))
  // Le 1er janvier 2024 est un lundi.
  const dayName = (i: number, weekday: 'short' | 'long') => new Date(2024, 0, 1 + i).toLocaleDateString(LOCALES[lang], { weekday })
  const weekdays = habits.weekdays.map((value, i) => ({ key: String(i), label: dayName(i, 'short').replace('.', ''), value: value ?? 0 }))
  const topSlot = peak(slots.map(s => s.value))
  const topDay = peak(weekdays.map(d => d.value))
  return (
    <Section title={t('admin.habits')} hint={t('admin.average', { n: habits.days })}>
      <ChartTitle title={t('admin.bySlot', { n: step })}
        hint={topSlot < 0 ? undefined : t('admin.peak', { v: `${topSlot * step}h-${(topSlot + 1) * step}h` })} />
      <Bars bars={slots} hot={topSlot} />
      <ChartTitle title={t('admin.byWeekday')} hint={topDay < 0 ? undefined : t('admin.peak', { v: dayName(topDay, 'long') })} />
      <Bars bars={weekdays} hot={topDay} />
      <Text style={adminStyles.meta}>{t('admin.habitsHint')}</Text>
    </Section>
  )
}

function Countries({ data, countries }: { data: Overview; countries: NonNullable<Overview['countries']> }) {
  const { t, lang } = useT()
  const known = countries.reduce((sum, c) => sum + c.users, 0)
  const opened = data.funnel.find(f => f.step === 'opened')?.users ?? 0
  return (
    <Section title={t('admin.countries')} hint={t('admin.countriesKnown', { n: known, total: opened })}>
      {countries.map(c => <ShareRow key={c.code} label={countryName(c.code, lang)} users={c.users} total={known} />)}
      {opened > known && <Text style={adminStyles.meta}>{t('admin.countriesLater')}</Text>}
    </Section>
  )
}
