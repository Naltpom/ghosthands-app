import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { pickInOrder } from '../../favorites/model'
import { loadFavorites } from '../../favorites/store'
import { fetchCatalog, type SheetSummary } from '../../lib/catalog'
import { useT } from '../../lib/usePrefs'
import type { Post } from '../../social/types'
import { PostRow } from '../../social/ui/PostRow'
import { ScreenTitle } from '../../ui/ScreenTitle'
import { SongRow } from '../../ui/SongRow'
import { colors, fonts } from '../../ui/theme'
import { useStopOnBlur } from '../../listen/store'

/** Morceaux du catalogue et publications mis en favori, du plus récent. */
export default function FavoritesTab() {
  const { t } = useT()
  const [sheets, setSheets] = useState<SheetSummary[] | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [failed, setFailed] = useState(false)
  useStopOnBlur()
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      const [fav, catalog] = await Promise.all([loadFavorites(), fetchCatalog()])
      setSheets(pickInOrder(fav.sheets, catalog))
      setPosts(fav.posts)
      setFailed(false)
    } catch {
      setSheets(s => s ?? [])
      setFailed(true)
    }
  }, [])
  useFocusEffect(useCallback(() => { void load() }, [load]))

  const empty = !!sheets && !sheets.length && !posts.length
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScreenTitle title={t('tabs.favorites')} />
      {!sheets ? <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} /> : (
        <ScrollView contentContainerStyle={{ gap: 20, paddingBottom: 24 }}
          refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.accent}
            onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false) }} />}>
          {empty && <Text style={styles.empty}>{t(failed ? 'favorites.error' : 'favorites.empty')}</Text>}
          {sheets.length > 0 && (
            <View style={{ gap: 4 }}>
              <Text style={styles.h2} accessibilityRole="header">{t('favorites.songs')}</Text>
              <Text style={styles.offline}>{t('favorites.offline')}</Text>
              {sheets.map(s => <SongRow key={s.id} sheet={s} />)}
            </View>
          )}
          {posts.length > 0 && (
            <View style={{ gap: 10 }}>
              <Text style={styles.h2} accessibilityRole="header">{t('favorites.community')}</Text>
              {posts.map(p => <PostRow key={p.id} post={p} onChange={patch => setPosts(list => list.map(x => (x.id === p.id ? { ...x, ...patch } : x)))} />)}
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 12, gap: 16 },
  h2: { color: colors.strong, fontSize: 20, fontFamily: fonts.title },
  offline: { color: colors.mute, fontSize: 13, marginBottom: 4 },
  empty: { color: colors.mute, textAlign: 'center', marginTop: 32, lineHeight: 20 },
})
