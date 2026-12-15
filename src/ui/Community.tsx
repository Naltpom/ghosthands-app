import { router, useFocusEffect } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import type { CommunityGroove } from '../lib/compose'
import { listCommunity } from '../lib/compositions'
import { useT } from '../lib/usePrefs'
import { Button } from './Button'
import { VoteButton } from './VoteButton'
import { colors } from './theme'

type Sort = 'top' | 'new'

/** Morceaux proposés par les membres : on écoute, on vote, les plus aimés peuvent passer sur les comptes Ghost Hands. */
export function Community() {
  const { t } = useT()
  const [sort, setSort] = useState<Sort>('top')
  const [items, setItems] = useState<CommunityGroove[] | null>(null)
  const [next, setNext] = useState<number | null>(null)
  const [error, setError] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const gen = useRef(0)

  const load = useCallback(async (offset = 0, by: Sort = sort) => {
    const g = offset === 0 ? ++gen.current : gen.current
    try {
      const d = await listCommunity(by, offset)
      if (g !== gen.current) return
      setItems(prev => (offset === 0 ? d.items : [...(prev ?? []), ...d.items]))
      setNext(d.next_offset)
      setError(false)
    } catch {
      if (g === gen.current) { setItems(prev => prev ?? []); setError(true) }
    }
  }, [sort])

  useFocusEffect(useCallback(() => { void load(0) }, [load]))

  const update = (id: number, patch: Partial<CommunityGroove>) => setItems(list => list?.map(x => (x.id === id ? { ...x, ...patch } : x)) ?? null)

  return (
    <FlatList data={items ?? []} keyExtractor={g => String(g.id)} contentContainerStyle={{ gap: 10, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.accent}
        onRefresh={async () => { setRefreshing(true); await load(0); setRefreshing(false) }} />}
      onEndReachedThreshold={0.4} onEndReached={() => { if (next !== null) void load(next) }}
      ListHeaderComponent={
        <View style={{ gap: 12, marginBottom: 4 }}>
          <Text style={styles.intro}>{t('community.intro')}</Text>
          <View style={styles.sorts}>
            {(['top', 'new'] as const).map(s => (
              <Button key={s} label={t(s === 'top' ? 'community.top' : 'community.new')} kind={sort === s ? 'chipOn' : 'chip'}
                onPress={() => { setSort(s); setItems(null); void load(0, s) }} />
            ))}
          </View>
        </View>
      }
      ListEmptyComponent={items ? <Text style={styles.empty}>{t(error ? 'community.error' : 'community.empty')}</Text>
        : <ActivityIndicator color={colors.accent} style={{ marginTop: 32 }} />}
      ListFooterComponent={next !== null && items?.length ? <ActivityIndicator color={colors.accent} style={{ marginVertical: 16 }} /> : undefined}
      renderItem={({ item }) => (
        <View style={styles.row}>
          <Pressable accessibilityRole="button" onPress={() => router.push(`/community/${item.id}`)} style={styles.main}>
            <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
            <Text style={styles.sub} numberOfLines={1}>
              {t('community.by', { name: item.credit_name })} · {item.bpm} BPM · {item.beats_per_bar}/4
            </Text>
            {item.status === 'selected' && <Text style={styles.picked}>{t('community.selected')}</Text>}
          </Pressable>
          <VoteButton groove={item} onChange={g => update(item.id, g)} />
        </View>
      )} />
  )
}

const styles = StyleSheet.create({
  intro: { color: colors.mute, fontSize: 14, lineHeight: 20 },
  sorts: { flexDirection: 'row', gap: 8 },
  empty: { color: colors.mute, textAlign: 'center', marginTop: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  main: { flex: 1, minWidth: 0, gap: 2, minHeight: 44, justifyContent: 'center' },
  title: { color: colors.strong, fontSize: 15, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 13 },
  picked: { color: colors.free, fontSize: 12, fontWeight: '700', marginTop: 2 },
})
