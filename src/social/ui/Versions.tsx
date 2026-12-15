import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useT } from '../../lib/usePrefs'
import { colors } from '../../ui/theme'
import { listPosts } from '../api'
import type { Post } from '../types'
import { PostRow } from './PostRow'

/** Versions de la communauté d'un morceau du catalogue, les plus aimées d'abord. */
export function Versions({ piece }: { piece: string }) {
  const { t } = useT()
  const [items, setItems] = useState<Post[] | null>(null)

  useEffect(() => { listPosts({ sort: 'top', piece }).then(d => setItems(d.items.slice(0, 10)), () => setItems([])) }, [piece])

  if (!items) return null
  const update = (id: number, patch: Partial<Post>) => setItems(l => l?.map(x => (x.id === id ? { ...x, ...patch } : x)) ?? null)
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.h2}>{t('social.versions')}</Text>
      {items.length === 0 ? <Text style={styles.sub}>{t('social.versionsEmpty')}</Text>
        : items.map(p => <PostRow key={p.id} post={p} onChange={patch => update(p.id, patch)} />)}
    </View>
  )
}

const styles = StyleSheet.create({
  h2: { color: colors.mute, fontSize: 15, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 14 },
})
