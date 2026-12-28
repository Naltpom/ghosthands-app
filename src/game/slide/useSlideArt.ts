import type { SkImage } from '@shopify/react-native-skia'
import { useCallback, useMemo } from 'react'
import { COMMON, type Decor } from './decors'
import type { SlideArt } from './draw'
import { decoded, useImages } from './useImages'
import { worldArt } from './world'

let pucks: Promise<SkImage> | null = null

/** Images du décor choisi, chargées seulement quand il est demandé ; null tant qu'elles n'y sont pas toutes. */
export function useSlideArt(decor: Decor | null): SlideArt | null {
  const sources = useMemo(() => decor && [decor.objects, decor.back, decor.road, decor.rig], [decor])
  const build = useCallback(async ([objects, back, road, rig]: SkImage[]): Promise<SlideArt> => {
    const common = await (pucks ??= decoded(COMMON.image).catch(e => { pucks = null; throw e }))
    return { ...worldArt(decor as Decor, objects, back, road), rig, pucks: common }
  }, [decor])
  return useImages(sources, build)
}
