import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput } from 'react-native'
import { Tap } from '../../ui/Tap'
import { SafeAreaView } from 'react-native-safe-area-context'
import { fetchCatalog, type SheetSummary } from '../../lib/catalog'
import { useT } from '../../lib/usePrefs'
import { setPiece } from '../../social/api'
import { BackButton } from '../../ui/BackButton'
import { colors } from '../../ui/theme'
import { notify } from '../../ui/dialog'

/** Morceau d'origine d'une publication : un morceau du catalogue, ou aucun pour une composition originale. */
export default function PickPiece() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t } = useT()
  const [sheets, setSheets] = useState<SheetSummary[] | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => { fetchCatalog().then(setSheets, () => setSheets([])) }, [])

  const pieces = useMemo(() => {
    const q = query.trim().toLowerCase()
    const seen = new Map<string, SheetSummary>()
    for (const s of sheets ?? []) if (!seen.has(s.piece_slug) && (!q || `${s.title} ${s.composer ?? ''}`.toLowerCase().includes(q))) seen.set(s.piece_slug, s)
    return [...seen.values()]
  }, [sheets, query])

  const choose = (slug: string | null) => setPiece(Number(id), slug).then(() => router.back(), () => notify(t('common.error')))

  return (
    <SafeAreaView style={styles.screen}>
      <BackButton />
      <Text style={styles.h1} accessibilityRole="header">{t('social.originalPick')}</Text>
      <TextInput value={query} onChangeText={setQuery} placeholder={t('social.originalSearch')} placeholderTextColor={colors.mute}
        style={styles.search} autoCorrect={false} accessibilityLabel={t('social.originalSearch')} />
      {!sheets ? <ActivityIndicator color={colors.accent} /> : (
        <FlatList data={pieces} keyExtractor={s => s.piece_slug} contentContainerStyle={{ gap: 8, paddingBottom: 24 }}
          ListHeaderComponent={
            <Tap accessibilityRole="button" onPress={() => choose(null)} style={[styles.row, { marginBottom: 8 }]}>
              <Text style={styles.title}>{t('social.originalNone')}</Text>
            </Tap>
          }
          renderItem={({ item }) => (
            <Tap accessibilityRole="button" onPress={() => choose(item.piece_slug)} style={styles.row}>
              <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
              {!!item.composer && <Text style={styles.sub} numberOfLines={1}>{item.composer}</Text>}
            </Tap>
          )} />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 16 },
  h1: { color: colors.strong, fontSize: 24, fontWeight: '700' },
  search: { height: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, color: colors.text, paddingHorizontal: 14, fontSize: 15 },
  row: { minHeight: 52, justifyContent: 'center', padding: 12, borderRadius: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  title: { color: colors.text, fontSize: 15, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 13 },
})
