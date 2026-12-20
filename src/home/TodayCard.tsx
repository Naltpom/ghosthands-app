import { router } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import type { Progress } from '../progress/api'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { colors, fonts } from '../ui/theme'
import { dayState, minutesLeft, weekday } from './logic'

/** Série du jour en haut de l'accueil : la semaine (jouée, gelée, aujourd'hui), le temps qui reste, et Jouer qui relance
 * le dernier morceau. Toucher la carte ouvre la progression et les récompenses. */
export function TodayCard({ p }: { p: Progress | null }) {
  const { t, lang } = useT()
  const { user, signIn } = useSession()
  if (user && !p) return <View style={[styles.card, styles.empty]} />
  if (!p) return (
    <Pressable accessibilityRole="button" onPress={() => void signIn()} style={styles.card}>
      <Text style={styles.sub}>{t('home.signedOut')}</Text>
    </Pressable>
  )
  const left = minutesLeft(p)
  const last = p.songs[0]
  const line = !p.total_seconds ? t('progress.empty') : left > 0 ? t('progress.keep', { min: left }) : t('home.done')
  return (
    <Pressable accessibilityRole="button" accessibilityHint={t('rewards.title')} onPress={() => router.push('/progress')}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}>
      <View style={styles.row}>
        <Icon name="flame" size={30} color={p.streak ? colors.streak : colors.mute} />
        <View style={{ flex: 1 }}>
          <Text style={styles.big}>{p.streak === 1 ? t('home.day') : t('home.days', { n: p.streak })}</Text>
          <Text style={styles.small}>{t('home.streakBest', { n: p.best_streak })}</Text>
        </View>
        <Text style={styles.points}>{t('home.points', { n: p.points })}</Text>
      </View>
      <View style={styles.week} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {p.week.map((d, i) => {
          const s = dayState(p, d, i === p.week.length - 1)
          return (
            <View key={d.day} style={styles.day}>
              <View style={[styles.dot, s === 'played' && styles.played, s === 'frozen' && styles.frozen, s === 'today' && styles.today]}>
                {s === 'frozen' && <Icon name="snow" size={14} color={colors.bg} />}
              </View>
              <Text style={styles.small}>{weekday(d.day, lang)}</Text>
            </View>
          )
        })}
      </View>
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.line}>{line}</Text>
          <Text style={styles.small} numberOfLines={1}>
            {[t('home.freezes', { n: p.freezes, max: p.max_freezes }), last?.title].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <Button label={t('home.play')} accessibilityLabel={last ? `${t('home.play')} ${last.title}` : undefined} style={styles.play}
          icon={<Icon name="play" size={16} color={colors.bg} />}
          onPress={() => router.push(last ? { pathname: '/play/[id]', params: { id: last.sheet_id } } : '/library')} />
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  empty: { minHeight: 172 },
  card: { gap: 14, padding: 16, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  big: { color: colors.strong, fontSize: 26, lineHeight: 30, fontFamily: fonts.title },
  small: { color: colors.mute, fontSize: 12 },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 21 },
  points: { color: colors.bg, backgroundColor: colors.pro, fontSize: 12, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 999, overflow: 'hidden' },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 5 },
  dot: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  played: { backgroundColor: colors.streak, borderColor: colors.streak },
  frozen: { backgroundColor: colors.frozen, borderColor: colors.frozen },
  today: { borderColor: colors.streak },
  line: { color: colors.text, fontSize: 14, lineHeight: 19 },
  play: { minHeight: 44 },
})
