import type { SkImage } from '@shopify/react-native-skia'
import { useCallback, useMemo } from 'react'
import type { Decor } from '../game/slide/decors'
import { useImages } from '../game/slide/useImages'
import { worldArt } from '../game/slide/world'
import type { InstrumentKey } from '../instruments'
import { INSTRUMENT_SHEETS } from './art'
import { rideArt } from './draw'
import type { RideArt } from './scene'

/** Images de la vue parcours, null sans décor ou tant qu'elles chargent. À tenir par l'écran : la vue est recréée à chaque
 * passage en plein écran ou en paysage, et les rechargerait. */
export function useRideArt(instrument: InstrumentKey, decor: Decor | null): RideArt | null {
  const sources = useMemo(() => decor && [decor.objects, decor.back, decor.road, INSTRUMENT_SHEETS[instrument]], [decor, instrument])
  const build = useCallback(([objects, back, road, sheet]: SkImage[]) => rideArt(worldArt(decor as Decor, objects, back, road), sheet), [decor])
  return useImages(sources, build)
}
