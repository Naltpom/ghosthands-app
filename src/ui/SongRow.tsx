import { router } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { SheetSummary } from '../lib/catalog'
import { useT } from '../lib/usePrefs'
import { Icon } from './Icon'
import { SongThumb } from './SongThumb'
import { colors } from './theme'

/** Un morceau du catalogue dans une liste : vignette, titre, compositeur, gratuit ou verrouillé. */
export function SongRow({ sheet }: { sheet: SheetSummary }) {
  const { t } = useT()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${sheet.title}${sheet.composer ? `, ${sheet.composer}` : ''}, ${t(sheet.free ? 'catalog.free' : 'catalog.pro')}`}
      onPress={() => router.push(`/song/${sheet.id}`)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}>
      <SongThumb id={sheet.id} instrument={sheet.instrument} width={56} height={56} badge />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.title} numberOfLines={1}>{sheet.title}</Text>
        {!!sheet.composer && <Text style={styles.sub} numberOfLines={1}>{sheet.composer}</Text>}
      </View>
      {sheet.free
        ? <Text style={styles.free}>{t('catalog.free')}</Text>
        : <Icon name="lock" size={18} color={colors.mute} />}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64 },
  title: { color: colors.strong, fontSize: 16, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 13 },
  free: { color: colors.free, fontSize: 12, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: '#12302A' },
})
