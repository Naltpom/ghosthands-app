import { loadData, Skia, type DataModule, type SkImage } from '@shopify/react-native-skia'
import { useEffect, useState } from 'react'
import { reportError } from '../../telemetry'
import { COMMON, type Decor } from './decors'
import { slideArt, type SlideArt } from './draw'

/** Parcourir les décors du doigt ne décode que celui où l'on s'arrête. */
const SETTLE_MS = 200
/** Le temps que la dernière image dessinée quitte l'écran. */
const RELEASE_MS = 1000

/** Image décodée dès le chargement : sinon la première image de la partie la décode sur le fil de l'interface. */
async function decoded(source: DataModule): Promise<SkImage> {
  const image = await loadData(source, data => Skia.Image.MakeImageFromEncoded(data))
  if (!image) throw new Error('slide art: unreadable image')
  const pixels = image.makeNonTextureImage()
  if (!pixels) return image
  image.dispose()
  return pixels
}

let pucks: Promise<SkImage> | null = null

/** Images du décor choisi, chargées seulement quand il est demandé ; null tant qu'elles n'y sont pas toutes. */
export function useSlideArt(decor: Decor | null): SlideArt | null {
  const [art, setArt] = useState<SlideArt | null>(null)
  useEffect(() => {
    if (!decor) return
    let live = true
    let images: SkImage[] = []
    // Un décor pèse près de 30 Mo une fois décodé : on le rend sans attendre le ramasse-miettes.
    const release = () => { for (const i of images.splice(0)) i.dispose() }
    const timer = setTimeout(() => {
      Promise.all([decor.objects, decor.rig, decor.back, decor.road].map(decoded)).then(async all => {
        images = all
        const [objects, rig, back, road] = all
        const common = await (pucks ??= decoded(COMMON.image).catch(e => { pucks = null; throw e }))
        if (live) setArt(slideArt(decor, objects, rig, back, road, common))
        else release()
      }).catch(reportError)
    }, SETTLE_MS)
    return () => {
      live = false
      clearTimeout(timer)
      setArt(null)
      setTimeout(release, RELEASE_MS)
    }
  }, [decor])
  return art?.decor === decor ? art : null
}
