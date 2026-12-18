import { memo, useMemo } from 'react'
import { Image, StyleSheet, View } from 'react-native'
import { coverUri } from '../lib/catalog'
import { seededCover, type CoverNote } from '../lib/cover'
import { isInstrument } from '../instruments'
import { Icon } from './Icon'
import { NoteCover } from './NoteCover'
import { colors } from './theme'

/** Vignette d'un morceau : son image (catalogue : mise par l'admin ; communauté : `uri`), sinon ses notes ; pastille de
 * l'instrument en option. */
export const SongThumb = memo(function SongThumb({ id, instrument, width, height, radius = 10, noteHeight = 3, notes, hitLine, badge, uri: own }: {
  id: number; instrument?: string; width: number; height: number; radius?: number; noteHeight?: number
  notes?: CoverNote[]; hitLine?: boolean; badge?: boolean; uri?: string | null
}) {
  const uri = own === undefined ? coverUri(id) : own
  const fallback = useMemo(() => notes ?? seededCover(id, Math.max(6, Math.round(height / (noteHeight * 2.4)))), [notes, id, height, noteHeight])
  return (
    <View style={{ width, height }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {uri
        ? <Image source={{ uri }} style={{ width, height, borderRadius: radius, backgroundColor: colors.highway }} resizeMode="cover" />
        : <NoteCover notes={fallback} width={width} height={height} radius={radius} noteHeight={noteHeight} hitLine={hitLine} />}
      {badge && instrument && isInstrument(instrument) && (
        <View style={styles.badge}><Icon name={instrument} size={14} color={colors.text} /></View>
      )}
    </View>
  )
})

const styles = StyleSheet.create({
  badge: { position: 'absolute', right: -4, bottom: -4, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.raised,
    borderWidth: 2, borderColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
})
