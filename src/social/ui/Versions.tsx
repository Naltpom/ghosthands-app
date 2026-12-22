import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useT } from '../../lib/usePrefs'
import { colors } from '../../ui/theme'
import { listPosts } from '../api'
import { useLivePosts } from '../live'
import type { Post } from '../types'
import { PostRow } from './PostRow'

const NONE: Post[] = []

/** Versions de la communauté d'un morceau du catalogue, les plus aimées d'abord. */
export function Versions({ piece }: { piece: string }) {
  const { t } = useT()
  const [items, setItems] = useState<Post[] | null>(null)

  const shown = useLivePosts(items ?? NONE)

  useFocusEffect(useCallback(() => {
    listPosts({ sort: 'top', piece }).then(d => setItems(d.items.slice(0, 10)), () => setItems(l => l ?? []))
  }, [piece]))

  if (!items) return null
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.h2}>{t('social.versions')}</Text>
      {shown.length === 0 ? <Text style={styles.sub}>{t('social.versionsEmpty')}</Text>
        : shown.map(p => <PostRow key={p.id} post={p} />)}
    </View>
  )
}

const styles = StyleSheet.create({
  h2: { color: colors.mute, fontSize: 15, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 14 },
})
