import { router } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { SheetSummary } from '../lib/catalog'
import { canPlayAll } from '../lib/access'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { DifficultyBars } from '../listen/Difficulty'
import { PlayButton } from '../listen/PlayButton'
import { catalogCard } from '../listen/sources'
import { Icon } from './Icon'
import { SongThumb } from './SongThumb'
import { colors } from './theme'

/** Un morceau du catalogue dans une liste : vignette avec écoute de 15 s, titre, compositeur, niveau, gratuit ou verrouillé. */
export function SongRow({ sheet }: { sheet: SheetSummary }) {
  const { t } = useT()
  const { entitlement } = useSession()
  const playAll = canPlayAll(entitlement)
  const free = sheet.free || !!sheet.free_today
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${sheet.title}${sheet.composer ? `, ${sheet.composer}` : ''}, ${t(free || playAll ? 'catalog.free' : 'catalog.pro')}`}
      onPress={() => router.push(`/song/${sheet.id}`)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}>
      <View>
        <SongThumb id={sheet.id} instrument={sheet.instrument} width={56} height={56} badge />
        <View style={styles.listen} pointerEvents="box-none">
          <PlayButton k={`sheet:${sheet.id}`} title={sheet.title} size={30} make={() => catalogCard(sheet, playAll)} />
        </View>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={styles.title} numberOfLines={1}>{sheet.title}</Text>
        {!!sheet.composer && <Text style={styles.sub} numberOfLines={1}>{sheet.composer}</Text>}
        <DifficultyBars level={sheet.level} />
      </View>
      {free
        ? <Text style={styles.free}>{t('catalog.free')}</Text>
        : !playAll && <Icon name="lock" size={18} color={colors.mute} />}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64 },
  listen: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.strong, fontSize: 16, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 13 },
  free: { color: colors.free, fontSize: 12, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: '#12302A' },
})
