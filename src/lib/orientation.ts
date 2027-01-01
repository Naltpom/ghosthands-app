import * as ScreenOrientation from 'expo-screen-orientation'
import { Dimensions } from 'react-native'

const TABLET_MIN_DP = 600

/** Une tablette tourne librement ; un téléphone reste en portrait hors du plein écran du lecteur. */
export function isTablet(): boolean {
  const { width, height } = Dimensions.get('screen')
  return Math.min(width, height) >= TABLET_MIN_DP
}

export function lockLandscape(): Promise<void> {
  return ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE)
}

export function lockDefault(): Promise<void> {
  return isTablet() ? ScreenOrientation.unlockAsync() : ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP)
}
