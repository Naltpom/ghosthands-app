import type { ViewStyle } from 'react-native'
import { colors } from '../../ui/theme'

export const stageStyle: ViewStyle = { borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, backgroundColor: colors.highway }

/** Opacité du fond de la zone des notes quand le fond du morceau doit se voir à travers, assombri. */
export const CLEAR_LANES = 0.55

export const stageBox = (alpha: number): ViewStyle => (alpha < 1 ? { ...stageStyle, backgroundColor: 'transparent' } : stageStyle)
