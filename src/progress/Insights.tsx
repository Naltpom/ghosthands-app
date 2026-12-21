import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useT } from '../lib/usePrefs'
import { Icon } from '../ui/Icon'
import { colors } from '../ui/theme'
import { buckets } from './history'
import { localDay } from './meter'
import { loadMisses } from './misses'
import { weakest, type Weak } from './passages'
import type { Progress } from './api'

const WEEK_MS = 6 * 86400_000

/** Courbe de pratique (7 jours sans abonnement, tout l'historique avec) et mesures les plus ratées en mode M'attendre,
 * relevées sur le téléphone. */
export function Insights({ p }: { p: Progress }) {
  const { t } = useT()
  const [weak, setWeak] = useState<Weak[]>([])
  useFocusEffect(useCallback(() => {
    void loadMisses().then(list => setWeak(weakest(list, p.history_full ? null : localDay(new Date(Date.now() - WEEK_MS)))))
  }, [p.history_full]))
  const bars = buckets(p.history)
  const peak = Math.max(1, ...bars.map(d => d.seconds))

  return (
    <View style={{ gap: 12 }}>
      <View style={styles.card}>
        <Text style={styles.title} accessibilityRole="header">{t('progress.history')}</Text>
        <Text style={styles.sub}>{t(p.history_full ? 'progress.historyAll' : 'progress.historyWeek')}</Text>
        <View style={styles.chart} accessible accessibilityLabel={t('progress.history')}>
          {bars.map(d => (
            <View key={d.day} style={styles.track}>
              <View style={[styles.fill, { height: `${Math.max(3, Math.round((d.seconds / peak) * 100))}%` }]} />
            </View>
          ))}
        </View>
        {!p.history_full && (
          <Pressable accessibilityRole="link" onPress={() => router.push('/pro?why=stats')} style={styles.more}>
            <Icon name="lock" size={16} color={colors.pro} />
            <Text style={styles.moreText}>{t('progress.historyMore')}</Text>
          </Pressable>
        )}
      </View>
      <View style={styles.group}>
        <Text style={[styles.title, { padding: 14, paddingBottom: 4 }]} accessibilityRole="header">{t('progress.weak')}</Text>
        {!weak.length && <Text style={[styles.sub, { paddingHorizontal: 14, paddingBottom: 14 }]}>{t('progress.weakHint')}</Text>}
        {weak.map(w => (
          <Pressable key={`${w.song}:${w.bar}`} accessibilityRole="button" onPress={() => router.push(`/play/${w.song}`)}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.raised }]}>
            <Text style={styles.name} numberOfLines={1}>{w.title}</Text>
            <Text style={styles.sub}>{t('progress.weakRow', { bar: w.bar, n: w.misses })}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: { gap: 8, padding: 16, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  group: { borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  title: { color: colors.text, fontSize: 16, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 13, lineHeight: 18 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 80, marginTop: 4 },
  track: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  fill: { width: '100%', borderRadius: 3, backgroundColor: colors.accent },
  more: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  moreText: { color: colors.pro, fontSize: 14, fontWeight: '600' },
  row: { gap: 2, paddingHorizontal: 14, paddingVertical: 10, minHeight: 44 },
  name: { color: colors.text, fontSize: 15, fontWeight: '600' },
})
