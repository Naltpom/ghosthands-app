import { useFocusEffect } from 'expo-router'
import { useCallback, useRef, useState, type ReactElement } from 'react'
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text } from 'react-native'
import { colors } from '../../ui/theme'
import type { Page, Post } from '../types'
import { PostRow } from './PostRow'

interface Props {
  load: (offset: number) => Promise<Page<Post>>
  empty: string
  error: string
  header?: ReactElement
}

/** Liste paginée de publications ; `load` change quand le filtre change, ce qui recharge depuis le début. */
export function PostFeed({ load, empty, error, header }: Props) {
  const [items, setItems] = useState<Post[] | null>(null)
  const [next, setNext] = useState<number | null>(null)
  const [failed, setFailed] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const gen = useRef(0)

  const fetchPage = useCallback(async (offset: number) => {
    const g = offset === 0 ? ++gen.current : gen.current
    try {
      const d = await load(offset)
      if (g !== gen.current) return
      setItems(prev => (offset === 0 ? d.items : [...(prev ?? []), ...d.items]))
      setNext(d.next_offset)
      setFailed(false)
    } catch {
      if (g === gen.current) { setItems(prev => prev ?? []); setFailed(true) }
    }
  }, [load])

  useFocusEffect(useCallback(() => { void fetchPage(0) }, [fetchPage]))

  const update = (id: number, patch: Partial<Post>) => setItems(list => list?.map(x => (x.id === id ? { ...x, ...patch } : x)) ?? null)

  return (
    <FlatList data={items ?? []} keyExtractor={p => String(p.id)} contentContainerStyle={{ gap: 10, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.accent}
        onRefresh={async () => { setRefreshing(true); await fetchPage(0); setRefreshing(false) }} />}
      onEndReachedThreshold={0.4} onEndReached={() => { if (next !== null) void fetchPage(next) }}
      ListHeaderComponent={header}
      ListEmptyComponent={items ? <Text style={styles.empty}>{failed ? error : empty}</Text>
        : <ActivityIndicator color={colors.accent} style={{ marginTop: 32 }} />}
      ListFooterComponent={next !== null && items?.length ? <ActivityIndicator color={colors.accent} style={{ marginVertical: 16 }} /> : undefined}
      renderItem={({ item }) => <PostRow post={item} onChange={p => update(item.id, p)} />} />
  )
}

const styles = StyleSheet.create({
  empty: { color: colors.mute, textAlign: 'center', marginTop: 24, lineHeight: 20 },
})
