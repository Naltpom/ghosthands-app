import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { Translate } from '../lib/i18n'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { Icon } from '../ui/Icon'
import { colors } from '../ui/theme'
import { getProgress, type Progress } from './api'

const duration = (t: Translate, s: number) => {
  const m = Math.floor(s / 60)
  return m >= 60 ? t('progress.hours', { h: Math.floor(m / 60), m: m % 60 }) : t('progress.min', { n: m })
}

/** Série de jours, temps de pratique, morceaux maîtrisés et récents, dans Moi. */
export function ProgressCard() {
  const { t, lang } = useT()
  const { user } = useSession()
  const [p, setP] = useState<Progress | null>(null)
  useFocusEffect(useCallback(() => { if (user) getProgress().then(setP, () => {}) }, [user]))

  if (!user) return <View style={styles.card}><Text style={styles.sub}>{t('progress.signedOut')}</Text></View>
  if (!p) return null
  const peak = Math.max(p.streak_seconds, ...p.week.map(d => d.seconds))
  const left = Math.max(0, p.streak_seconds - p.today_seconds)
  const weekday = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(lang, { weekday: 'narrow' })
  return (
    <View style={{ gap: 12 }}>
      <Text style={styles.h2} accessibilityRole="header">{t('progress.title')}</Text>
      <View style={styles.card}>
        <View style={styles.stats}>
          <View style={styles.stat} accessible>
            <View style={styles.streak}><Icon name="bolt" size={18} color={p.streak ? colors.accent : colors.mute} /><Text style={styles.big}>{p.streak}</Text></View>
            <Text style={styles.label}>{t('progress.streak')}</Text>
            <Text style={styles.small}>{t('progress.streakBest', { n: p.best_streak })}</Text>
          </View>
          <View style={styles.stat} accessible>
            <Text style={styles.big}>{duration(t, p.today_seconds)}</Text>
            <Text style={styles.label}>{t('progress.today')}</Text>
            <Text style={styles.small}>{t('progress.total')} {duration(t, p.total_seconds)}</Text>
          </View>
          <View style={styles.stat} accessible>
            <Text style={styles.big}>{p.mastered}</Text>
            <Text style={styles.label}>{t('progress.mastered')}</Text>
          </View>
        </View>
        <View style={styles.week} accessible accessibilityLabel={`${t('progress.week')} : ${p.week.map(d => duration(t, d.seconds)).join(', ')}`}>
          {p.week.map(d => (
            <View key={d.day} style={styles.day}>
              <View style={styles.track}>
                <View style={[styles.fill, { height: `${Math.max(4, Math.round((d.seconds / peak) * 100))}%` },
                  d.seconds >= p.streak_seconds && { backgroundColor: colors.accent }]} />
              </View>
              <Text style={styles.small}>{weekday(d.day)}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.sub}>{!p.total_seconds ? t('progress.empty') : left > 0 && p.streak > 0 ? t('progress.keep', { min: Math.ceil(left / 60) }) : ''}</Text>
      </View>
      {p.songs.length > 0 && (
        <View style={styles.group}>
          <Text style={[styles.label, { padding: 14, paddingBottom: 4 }]}>{t('progress.recent')}</Text>
          {p.songs.slice(0, 5).map(s => (
            <Pressable key={s.sheet_id} accessibilityRole="button" onPress={() => router.push(`/song/${s.sheet_id}`)}
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.raised }]}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.title} numberOfLines={1}>{s.title}</Text>
                <Text style={styles.small}>{duration(t, s.seconds)} · {t('progress.tempo', { pct: s.best_tempo })}</Text>
              </View>
              {s.mastered && <Text style={styles.tag}>{t('progress.masteredTag')}</Text>}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  h2: { color: colors.strong, fontSize: 18, fontWeight: '700' },
  card: { gap: 16, padding: 16, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  group: { borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, gap: 2 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  big: { color: colors.strong, fontSize: 22, fontWeight: '700' },
  label: { color: colors.text, fontSize: 13, fontWeight: '600' },
  small: { color: colors.mute, fontSize: 12 },
  sub: { color: colors.mute, fontSize: 14, lineHeight: 20 },
  week: { flexDirection: 'row', gap: 8, height: 72 },
  day: { flex: 1, alignItems: 'center', gap: 4 },
  track: { flex: 1, width: '100%', justifyContent: 'flex-end', borderRadius: 6, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { width: '100%', borderRadius: 6, backgroundColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10 },
  title: { color: colors.text, fontSize: 15, fontWeight: '600' },
  tag: { color: colors.bg, backgroundColor: colors.free, fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
})
