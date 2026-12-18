import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import { API_URL } from '../lib/config'
import { SongThumb } from '../ui/SongThumb'
import { colors } from '../ui/theme'
import { ListenBar } from './ListenBar'
import { PlayButton } from './PlayButton'
import type { Take } from './store'

const HEIGHT = 200

export const imageUri = (path: string | null | undefined): string | null => (path ? API_URL + path : null)

interface Props {
  k: string
  id: number
  title: string
  image: string | null | undefined
  total: number
  make: () => Promise<Take>
}

/** Haut de la fiche d'un morceau de la communauté : son image carrée sur un fond flouté d'elle-même (sinon ses notes),
 * le bouton d'écoute et la barre de lecture. */
export function Cover({ k, id, title, image, total, make }: Props) {
  const width = useWindowDimensions().width - 40
  const uri = imageUri(image)
  return (
    <View style={{ gap: 6 }}>
      <View style={styles.frame}>
        {uri ? (
          <>
            <Image source={{ uri }} blurRadius={24} style={StyleSheet.absoluteFill} resizeMode="cover" />
            <View style={styles.dim} />
            <Image source={{ uri }} style={styles.square} accessibilityIgnoresInvertColors />
          </>
        ) : <SongThumb id={id} uri={null} width={width} height={HEIGHT} radius={20} noteHeight={7} hitLine />}
        <View style={styles.center} pointerEvents="box-none"><PlayButton k={k} title={title} size={64} make={make} /></View>
      </View>
      <ListenBar k={k} total={total} />
    </View>
  )
}

const styles = StyleSheet.create({
  frame: { height: HEIGHT, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.highway, alignItems: 'center', justifyContent: 'center' },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(6,9,20,0.45)' },
  square: { width: HEIGHT - 32, height: HEIGHT - 32, borderRadius: 14 },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
})
