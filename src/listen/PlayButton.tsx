import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { useT } from '../lib/usePrefs'
import { Icon } from '../ui/Icon'
import { colors } from '../ui/theme'
import { toggle, useListen, type Take } from './store'

interface Props {
  k: string
  title: string
  make: () => Promise<Take>
  size?: number
}

/** Bouton rond posé sur l'image d'un morceau : écoute ou pause. */
export function PlayButton({ k, title, make, size = 32 }: Props) {
  const { t } = useT()
  const s = useListen(k)
  const playing = s.status === 'playing'
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={playing ? t('listen.pause') : t('listen.play', { title })}
      accessibilityState={{ busy: s.status === 'loading' }} hitSlop={8} onPress={() => void toggle(k, make)}
      style={({ pressed }) => [styles.button, { width: size, height: size, borderRadius: size / 2 }, pressed && { opacity: 0.8 }]}>
      {s.status === 'loading'
        ? <ActivityIndicator size="small" color={colors.bg} />
        : <View style={!playing && { marginLeft: size * 0.06 }}><Icon name={playing ? 'pause' : 'play'} size={size * 0.5} color={colors.bg} /></View>}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 4 },
})
