import { StyleSheet } from 'react-native'
import { Tap } from '../ui/Tap'
import { canPlayAll } from '../lib/access'
import { fetchNotes } from '../lib/catalog'
import { useSession } from '../lib/session'
import { saveSong } from '../offline/store'
import { useT } from '../lib/usePrefs'
import { Icon } from '../ui/Icon'
import { colors } from '../ui/theme'
import type { FavoriteKind } from './model'
import { toggleFavorite, useFavoriteIds } from './store'

export function FavoriteButton({ kind, id }: { kind: FavoriteKind; id: number }) {
  const { t } = useT()
  const { user, signIn, entitlement } = useSession()
  const on = useFavoriteIds()[kind].has(id)

  const press = async () => {
    if (!user && !(await signIn())) return
    const adding = !on
    await toggleFavorite(kind, id).catch(() => {})
    if (adding && kind === 'sheet') void fetchNotes(id, canPlayAll(entitlement)).then(saveSong, () => {})
  }

  return (
    <Tap accessibilityRole="button" accessibilityLabel={t(on ? 'favorites.remove' : 'favorites.add')} accessibilityState={{ selected: on }}
      hitSlop={8} onPress={() => press()} style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }]}>
      <Icon name={on ? 'bookmarkFill' : 'bookmark'} size={22} color={on ? colors.accent : colors.text} />
    </Tap>
  )
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
})
