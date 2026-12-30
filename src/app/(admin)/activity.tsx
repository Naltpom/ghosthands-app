import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { getOverview } from '../../admin/api'
import type { Overview, Scope } from '../../admin/insights'
import { Audience } from '../../admin/stats/Audience'
import { Idle } from '../../admin/stats/Idle'
import { Usage } from '../../admin/stats/Usage'
import { AdminScreen, Segments } from '../../admin/ui'
import { useT } from '../../lib/usePrefs'
import { colors } from '../../ui/theme'

const VIEWS = ['audience', 'usage', 'idle'] as const

export default function Stats() {
  const { t } = useT()
  const [scope, setScope] = useState<Scope>('beta')
  const [days, setDays] = useState(7)
  const [view, setView] = useState<typeof VIEWS[number]>('audience')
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

  return (
    <AdminScreen title={t('admin.activity')}>
      <View style={styles.filters}>
        <Segments value={scope} onChange={setScope} options={[
          { key: 'beta', label: data?.scope === 'beta' ? t('admin.scopeBeta', { n: data.size }) : t('admin.beta') },
          { key: 'all', label: data?.scope === 'all' ? t('admin.scopeAll', { n: data.size }) : t('admin.all') }]} />
        <Segments value={String(days)} onChange={k => setDays(Number(k))}
          options={[7, 30].map(n => ({ key: String(n), label: t('admin.daysShort', { n }) }))} />
      </View>
      <View style={styles.tabs} accessibilityRole="tablist">
        {VIEWS.map(v => (
          <Pressable key={v} accessibilityRole="tab" accessibilityState={{ selected: v === view }} onPress={() => setView(v)}
            style={[styles.tab, v === view && { borderBottomColor: colors.accent }]}>
            <Text style={[styles.tabText, v === view && { color: colors.strong }]} numberOfLines={1}>
              {t(`admin.view.${v}`)}{v === 'idle' && data?.idle.length ? ` · ${data.idle.length}` : ''}
            </Text>
          </Pressable>
        ))}
      </View>
      <ScrollView key={view} contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.mute} />}>
        {error && <Text style={styles.error} accessibilityLiveRegion="polite">{t('common.error')}</Text>}
        {!data ? (error ? null : <ActivityIndicator color={colors.mute} />)
          : view === 'audience' ? <Audience data={data} />
          : view === 'usage' ? <Usage data={data} />
          : <Idle people={data.idle} />}
      </ScrollView>
    </AdminScreen>
  )
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  tabs: { flexDirection: 'row', marginTop: 6, borderBottomWidth: 1, borderBottomColor: colors.line },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabText: { color: colors.mute, fontSize: 14, fontWeight: '700' },
  list: { gap: 14, paddingTop: 14, paddingBottom: 40 },
  error: { color: colors.danger, fontSize: 14 },
})
