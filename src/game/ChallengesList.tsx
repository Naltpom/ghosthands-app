import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useT } from '../lib/usePrefs'
import { Icon } from '../ui/Icon'
import { colors } from '../ui/theme'
import { challengeSong, listChallenges, songParams, type Challenge } from './api'
import { formatScore } from './board'

/** Défis reçus, dans Moi : un toucher ouvre la partie dans le bon mode. */
export function ChallengesList() {
  const { t } = useT()
  const [items, setItems] = useState<Challenge[]>([])
  useFocusEffect(useCallback(() => { listChallenges().then(setItems, () => {}) }, []))
  if (!items.length) return null
  return (
    <View style={styles.group}>
      <Text style={styles.head}>{t('challenge.mine')}</Text>
      {items.slice(0, 5).map(c => (
        <Pressable key={c.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/game/[id]', params: { ...songParams(challengeSong(c)), level: c.level } })}
          style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.raised }]}>
          <Icon name="bolt" size={16} color={c.beaten ? colors.mute : colors.accent} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.title} numberOfLines={1}>{c.title}</Text>
            <Text style={styles.sub} numberOfLines={1}>{t('challenge.incoming', { handle: c.from, score: formatScore(c.level, c.score), mode: t(`game.level.${c.level}`) })}</Text>
          </View>
          {c.beaten && <Text style={styles.tag}>{t('challenge.beaten')}</Text>}
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  group: { borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  head: { color: colors.text, fontSize: 13, fontWeight: '600', padding: 14, paddingBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10 },
  title: { color: colors.text, fontSize: 15, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 12 },
  tag: { color: colors.bg, backgroundColor: colors.free, fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
})
