import { Platform } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

/** Barre d'onglets. L'iPhone réserve 34 pt sous l'écran pour un trait qui n'en occupe que 13 : les libellés descendent
 * juste au-dessus. Android garde toute la place de ses boutons. */
export function useTabBarSize() {
  const { bottom } = useSafeAreaInsets()
  const paddingBottom = Platform.OS === 'ios' && bottom > 0 ? Math.max(16, bottom - 14) : bottom + 8
  return { height: 56 + paddingBottom, paddingBottom }
}
