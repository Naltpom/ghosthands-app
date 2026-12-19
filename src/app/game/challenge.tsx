import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { gameSong, sendChallenge } from '../../game/api'
import type { Level } from '../../game/model'
import { ApiError } from '../../lib/api'
import { useT } from '../../lib/usePrefs'
import { listFriends } from '../../social/api'
import type { Author } from '../../social/types'
import { track } from '../../telemetry'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { colors, fonts } from '../../ui/theme'

/** Défier un ami de battre son meilleur score sur ce morceau et ce mode. */
export default function ChallengeFriend() {
  const { t } = useT()
  const { id, level, title, source } = useLocalSearchParams<{ id: string; level: Level; title?: string; source?: string }>()
  const [friends, setFriends] = useState<Author[] | null>(null)
  const [sent, setSent] = useState<Set<string>>(new Set())
  const [note, setNote] = useState<string | null>(null)
  useEffect(() => { listFriends().then(f => setFriends(f.friends), () => setFriends([])) }, [])

  const send = async (handle: string) => {
    setNote(null)
    try {
      await sendChallenge(handle, gameSong(id, source), level)
      track('challenge_sent')
      setSent(s => new Set(s).add(handle))
    } catch (e) {
      setNote(t(e instanceof ApiError && e.status === 409 ? 'challenge.noScore' : 'common.error'))
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <BackButton label={t('common.close')} glyph="×" />
      <View style={{ gap: 6 }}>
        <Text style={styles.h1} accessibilityRole="header">{t('challenge.title')}</Text>
        <Text style={styles.sub}>{t('challenge.sub', { title: title ?? '', mode: t(`game.level.${level}`) })}</Text>
      </View>
      {note && <Text style={styles.note} accessibilityLiveRegion="polite">{note}</Text>}
      {!friends ? <ActivityIndicator color={colors.accent} /> : !friends.length ? (
        <View style={{ gap: 12 }}>
          <Text style={styles.sub}>{t('challenge.noFriends')}</Text>
          <Button label={t('challenge.findFriends')} kind="ghost" onPress={() => { router.back(); router.push('/inbox') }} />
        </View>
      ) : (
        <FlatList data={friends} keyExtractor={f => f.handle} contentContainerStyle={{ gap: 8 }} renderItem={({ item }) => {
          const done = sent.has(item.handle)
          return (
            <Pressable accessibilityRole="button" disabled={done} onPress={() => void send(item.handle)}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}>
              <View style={styles.avatar}><Text style={styles.avatarText}>{item.handle.slice(0, 1).toUpperCase()}</Text></View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.name} numberOfLines={1}>@{item.handle}</Text>
                {item.display_name !== item.handle && <Text style={styles.sub} numberOfLines={1}>{item.display_name}</Text>}
              </View>
              {done ? <Text style={styles.done}>{t('challenge.sent')}</Text> : <Icon name="bolt" size={18} color={colors.accent} />}
            </Pressable>
          )
        }} />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 16 },
  h1: { color: colors.strong, fontSize: 28, lineHeight: 32, fontFamily: fonts.title },
  sub: { color: colors.mute, fontSize: 14, lineHeight: 20 },
  note: { color: colors.text, backgroundColor: colors.line, borderRadius: 12, padding: 12, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.accent, fontSize: 17, fontWeight: '700' },
  name: { color: colors.text, fontSize: 15, fontWeight: '600' },
  done: { color: colors.free, fontSize: 13, fontWeight: '700' },
})
