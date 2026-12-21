import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useT } from '../../lib/usePrefs'
import { Icon } from '../../ui/Icon'
import { colors } from '../../ui/theme'
import { getPostStats } from '../api'
import type { PostStats as Stats } from '../types'

/** Stats d'une publication pour son auteur : écoutes et likes pour tous, le reste et la courbe avec Créateur. */
export function PostStats({ id }: { id: number }) {
  const { t } = useT()
  const [s, setS] = useState<Stats | null>(null)
  useEffect(() => {
    let alive = true
    getPostStats(id).then(r => { if (alive) setS(r) }, () => {})
    return () => { alive = false }
  }, [id])
  if (!s) return null
  const figures: [string, number][] = [['stats.views', s.views], ['stats.likes', s.likes]]
  if (s.full) figures.push(['stats.completes', s.completes ?? 0], ['stats.players', s.players ?? 0])
  const peak = Math.max(1, ...(s.curve ?? []).map(d => d.views))
  return (
    <View style={styles.card}>
      <Text style={styles.title} accessibilityRole="header">{t('stats.title')}</Text>
      <Text style={styles.sub}>{t('stats.window')}</Text>
      <View style={styles.figures}>
        {figures.map(([k, n]) => (
          <View key={k} style={styles.figure} accessible>
            <Text style={styles.big}>{n}</Text>
            <Text style={styles.sub}>{t(k as 'stats.views')}</Text>
          </View>
        ))}
      </View>
      {s.curve && (
        <View style={styles.chart}>
          {s.curve.map(d => <View key={d.day} style={[styles.bar, { height: `${Math.max(3, Math.round((d.views / peak) * 100))}%` }]} />)}
        </View>
      )}
      {!s.full && (
        <Pressable accessibilityRole="link" onPress={() => router.push('/pro?why=songstats')} style={styles.more}>
          <Icon name="lock" size={16} color={colors.pro} />
          <Text style={styles.moreText}>{t('stats.more')}</Text>
        </Pressable>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  card: { gap: 8, padding: 16, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  title: { color: colors.text, fontSize: 16, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 13 },
  figures: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 4 },
  figure: { minWidth: 72, gap: 2 },
  big: { color: colors.strong, fontSize: 22, fontWeight: '700' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 56, marginTop: 4 },
  bar: { flex: 1, borderRadius: 2, backgroundColor: colors.accent },
  more: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  moreText: { color: colors.pro, fontSize: 14, fontWeight: '600' },
})
