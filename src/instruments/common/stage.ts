import type { ViewStyle } from 'react-native'
import type { BackdropPref } from '../../lib/prefs'
import { colors } from '../../ui/theme'

export const stageStyle: ViewStyle = { borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, backgroundColor: colors.highway }

/** Opacité du fond de la zone des notes : presque transparent quand le fond du morceau passe sous les notes, car les
 * dessins sont déjà de nuit et un voile plus fort les efface. */
export const laneAlpha = (backdrop: BackdropPref): number => (backdrop === 'notes' ? 0.15 : 1)

export const stageBox = (alpha: number): ViewStyle => (alpha < 1 ? { ...stageStyle, backgroundColor: 'transparent' } : stageStyle)
