import { router, type Href } from 'expo-router'
import type { ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useT } from '../lib/usePrefs'
import { SongThumb } from '../ui/SongThumb'
import { colors, fonts } from '../ui/theme'

export interface ShelfItem { key: string; title: string; sub: string; href: Href; thumb: ReactNode }

const W = 132

/** Rang horizontal de l'accueil, avec « Tout voir » quand il y a une page complète. */
export function Shelf({ title, items, all }: { title: string; items: ShelfItem[]; all?: Href }) {
  const { t } = useT()
  if (!items.length) return null
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.head}>
        <Text style={styles.h2} accessibilityRole="header">{title}</Text>
        {all && <Text style={styles.all} accessibilityRole="link" onPress={() => router.push(all)} suppressHighlighting>{t('home.seeAll')}</Text>}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
        {items.map(it => (
          <Pressable key={it.key} accessibilityRole="button" accessibilityLabel={`${it.title}, ${it.sub}`} onPress={() => router.push(it.href)}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}>
            {it.thumb}
            <View style={styles.text}>
              <Text style={styles.title} numberOfLines={1}>{it.title}</Text>
              <Text style={styles.sub} numberOfLines={1}>{it.sub}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  )
}

export const thumb = (id: number, instrument?: string, uri?: string | null) =>
  <SongThumb id={id} instrument={instrument} uri={uri} width={W} height={84} radius={0} noteHeight={4} />

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  h2: { color: colors.strong, fontSize: 19, fontFamily: fonts.title },
  all: { color: colors.accent, fontSize: 14, paddingVertical: 10, paddingLeft: 12 },
  scroll: { marginHorizontal: -16, flexGrow: 0 },
  row: { gap: 10, paddingHorizontal: 16 },
  card: { width: W, borderRadius: 14, backgroundColor: colors.card, overflow: 'hidden' },
  text: { paddingHorizontal: 10, paddingVertical: 8, gap: 2 },
  title: { color: colors.text, fontSize: 14, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 12 },
})
