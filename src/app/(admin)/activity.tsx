import { router } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSeenLabel } from '../../admin/ActivityLines'
import { displayName, PLATFORM_NAMES, seen } from '../../admin/activity'
import { getOverview } from '../../admin/api'
import { duration, percent, type Overview, type Scope } from '../../admin/insights'
import { MemberRow } from '../../admin/MemberRow'
import { useScreenLabel } from '../../admin/useScreenLabel'
import { AdminScreen, adminStyles, Kpis, Section, Segments } from '../../admin/ui'
import { useT } from '../../lib/usePrefs'
import { colors } from '../../ui/theme'


function Bars({ days }: { days: Overview['by_day'] }) {
  const { t } = useT()
  const max = Math.max(1, ...days.map(d => d.users))
  return (
    <>
      <View style={styles.bars} accessible accessibilityLabel={days.map(d => `${d.day} ${d.users}`).join(', ')}>
        {days.map((d, i) => (
          <View key={d.day} style={[styles.bar, { height: `${Math.max(4, (d.users / max) * 100)}%`,
            backgroundColor: i === days.length - 1 ? colors.accent : colors.border }]} />
        ))}
      </View>
      <View style={styles.barLegend}><Text style={adminStyles.meta}>{days[0]?.day.slice(5).split('-').reverse().join('/')}</Text>
        <Text style={adminStyles.meta}>{t('admin.today')}</Text></View>
    </>
  )
}

export default function Activity() {
  const { t } = useT()
  const label = useSeenLabel()
  const screen = useScreenLabel()
  const [scope, setScope] = useState<Scope>('beta')
  const [days, setDays] = useState(7)
  const [data, setData] = useState<Overview | null>(null)
  const [error, setError] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const request = useRef(0)
  const load = useCallback(async () => {
    const id = ++request.current
    try {
      const d = await getOverview(scope, days)
      if (id === request.current) { setData(d); setError(false) }
    } catch { if (id === request.current) setError(true) }
  }, [scope, days])
  useEffect(() => { void load() }, [load])
  const refresh = async () => { setRefreshing(true); await load(); setRefreshing(false) }

  const now = Date.now()
  const active = data?.active ?? 0
  return (
    <AdminScreen title={t('admin.activity')}>
      <ScrollView contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.mute} />}>
        <View style={styles.filters}>
          <Segments value={scope} onChange={setScope} options={[
            { key: 'beta', label: scope === 'beta' && data ? t('admin.scopeBeta', { n: data.size }) : t('admin.beta') },
            { key: 'all', label: t('admin.all') }]} />
          <Segments value={String(days)} onChange={k => setDays(Number(k))}
            options={[7, 30].map(n => ({ key: String(n), label: t('admin.daysShort', { n }) }))} />
        </View>
        {error && <Text style={styles.error} accessibilityLiveRegion="polite">{t('common.error')}</Text>}
        {!data ? (error ? null : <ActivityIndicator color={colors.mute} />) : (
          <>
            <Kpis items={[
              { label: t('admin.kpiToday'), value: `${data.active_today} / ${data.size}`, hint: t('admin.kpiTodayHint', { n: data.online }), ok: data.online > 0 },
              { label: t('admin.kpiActive', { n: data.days }), value: String(active), hint: t('admin.kpiActiveHint', { pct: percent(active, data.size) }) },
              { label: t('admin.kpiPractice'), value: duration(data.practice_seconds),
                hint: active ? t('admin.kpiPerActive', { v: duration(data.practice_seconds / active) }) : undefined },
              { label: t('admin.kpiGames'), value: String(data.games),
                hint: active ? t('admin.kpiPerActive', { v: Math.round(data.games / active) }) : undefined },
            ]} />
            <Section title={t('admin.perDay')} hint={t('admin.daysShort', { n: data.days })}><Bars days={data.by_day} /></Section>
            <Section title={t('admin.funnel')}>
              {data.funnel.map(f => {
                const pct = percent(f.users, data.size)
                return (
                  <View key={f.step} style={{ gap: 4 }}>
                    <View style={styles.between}>
                      <Text style={styles.text}>{t(`admin.step.${f.step}`)}</Text>
                      <Text style={adminStyles.meta}><Text style={styles.strong}>{f.users}</Text> · {pct} %</Text>
                    </View>
                    <View style={styles.track}><View style={[styles.fill, { width: `${pct}%` }]} /></View>
                  </View>
                )
              })}
            </Section>
            <Section title={t('admin.features')} hint={t('admin.daysShort', { n: data.days })}>
              <View style={styles.chips}>
                {data.features.map(f => (
                  <Text key={f.name} style={[styles.chip, !f.users && { color: colors.mute }]}>
                    {t(`admin.feature.${f.name}`)} <Text style={styles.strong}>{f.users}</Text>
                  </Text>
                ))}
              </View>
            </Section>
            <Section title={t('admin.topSongs')}>
              {data.songs.length ? data.songs.map((s, i) => (
                <View key={s.id} style={styles.song}>
                  <Text style={[adminStyles.meta, { width: 16 }]}>{i + 1}</Text>
                  <Text style={[styles.text, { flex: 1 }]} numberOfLines={1}>{s.title}</Text>
                  <Text style={adminStyles.meta}>{t('admin.songUsers', { n: s.users, t: duration(s.seconds) })}</Text>
                </View>
              )) : <Text style={adminStyles.meta}>{t('admin.noSongs')}</Text>}
            </Section>
            {data.screens.length > 0 && (
              <Section title={t('admin.topScreens')} hint={t('admin.daysShort', { n: data.days })}>
                {data.screens.map(s => (
                  <View key={s.name} style={styles.song}>
                    <Text style={[styles.text, { flex: 1 }]} numberOfLines={1}>{screen(s.name)}</Text>
                    <Text style={adminStyles.meta}>{t('admin.screenUsers', { n: s.users, v: s.views })}</Text>
                  </View>
                ))}
              </Section>
            )}
            {data.idle.length > 0 && (
              <View style={{ gap: 8 }}>
                <Text style={styles.h2} accessibilityRole="header">{t('admin.idle')} <Text style={adminStyles.meta}>· {t('admin.idleHint')}</Text></Text>
                <View style={styles.rows}>
                  {data.idle.map((p, i) => {
                    const when = p.last_seen_at ? label(seen(p.last_seen_at, now)) : t('admin.never')
                    const meta = [p.platform && PLATFORM_NAMES[p.platform], t('admin.lastStep', { step: t(`admin.step.${p.stage}`) })].filter(Boolean).join(' · ')
                    return <MemberRow key={p.id} id={p.id} name={displayName(p)} meta={meta} first={i === 0}
                      tag={{ label: when, bg: colors.raised, fg: colors.danger }} onPress={() => router.push(`/(admin)/member/${p.id}`)} />
                  })}
                </View>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </AdminScreen>
  )
}

const styles = StyleSheet.create({
  list: { gap: 14, paddingBottom: 40 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  error: { color: colors.danger, fontSize: 14 },
  bars: { height: 96, flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  bar: { flex: 1, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  barLegend: { flexDirection: 'row', justifyContent: 'space-between' },
  between: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  text: { color: colors.text, fontSize: 14 },
  strong: { color: colors.strong, fontWeight: '700' },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.accent },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { color: colors.text, fontSize: 13, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: colors.raised, overflow: 'hidden' },
  song: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  h2: { color: colors.strong, fontSize: 16, fontWeight: '700' },
  rows: { borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
})
