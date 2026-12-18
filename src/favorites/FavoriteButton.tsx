import { Pressable, StyleSheet } from 'react-native'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { Icon } from '../ui/Icon'
import { colors } from '../ui/theme'
import type { FavoriteKind } from './model'
import { toggleFavorite, useFavoriteIds } from './store'

export function FavoriteButton({ kind, id }: { kind: FavoriteKind; id: number }) {
  const { t } = useT()
  const { user, signIn } = useSession()
  const on = useFavoriteIds()[kind].has(id)

  const press = async () => {
    if (!user && !(await signIn())) return
    await toggleFavorite(kind, id).catch(() => {})
  }

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t(on ? 'favorites.remove' : 'favorites.add')} accessibilityState={{ selected: on }}
      hitSlop={8} onPress={() => void press()} style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }]}>
      <Icon name={on ? 'bookmarkFill' : 'bookmark'} size={22} color={on ? colors.accent : colors.text} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
})
