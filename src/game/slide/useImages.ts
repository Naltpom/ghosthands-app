import { loadData, Skia, type DataModule, type SkImage } from '@shopify/react-native-skia'
import { useEffect, useState } from 'react'
import { reportError } from '../../telemetry'

/** Parcourir les décors du doigt ne décode que celui où l'on s'arrête. */
const SETTLE_MS = 200
/** Le temps que la dernière image dessinée quitte l'écran. */
const RELEASE_MS = 1000

/** Image décodée dès le chargement : sinon la première image de la partie la décode sur le fil de l'interface. */
export async function decoded(source: DataModule): Promise<SkImage> {
  const image = await loadData(source, data => Skia.Image.MakeImageFromEncoded(data))
  if (!image) throw new Error('scene art: unreadable image')
  const pixels = image.makeNonTextureImage()
  if (!pixels) return image
  image.dispose()
  return pixels
}

/** Images de `sources` (tableau stable), passées à `build` une fois toutes là ; null avant, et dès que `sources` change. */
export function useImages<T>(sources: DataModule[] | null, build: (images: SkImage[]) => T | Promise<T>): T | null {
  const [made, setMade] = useState<{ sources: DataModule[]; art: T } | null>(null)
  useEffect(() => {
    if (!sources) return
    let live = true
    let images: SkImage[] = []
    // Un décor pèse près de 30 Mo une fois décodé : on le rend sans attendre le ramasse-miettes.
    const release = () => { for (const i of images.splice(0)) i.dispose() }
    const timer = setTimeout(() => {
      Promise.all(sources.map(decoded)).then(async all => {
        images = all
        const art = await build([...all])
        if (live) setMade({ sources, art })
        else release()
      }).catch(reportError)
    }, SETTLE_MS)
    return () => {
      live = false
      clearTimeout(timer)
      setMade(null)
      setTimeout(release, RELEASE_MS)
    }
  }, [sources, build])
  return made?.sources === sources ? made?.art ?? null : null
}
