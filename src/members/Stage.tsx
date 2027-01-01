import { Canvas, createPicture, FilterMode, MipmapMode, Picture, rect, Skia, type SkImage } from '@shopify/react-native-skia'
import { memo } from 'react'
import { useDerivedValue, type SharedValue } from 'react-native-reanimated'
import { FILM, spotAt, type Glyph } from './show'

/** Case d'un chiffre sur sa planche (`assets/joined/digits`), quatre par rangée. */
export const CELL = { width: 420, height: 520, columns: 4 }

/** Place du film, qui remplit l'écran : échelle et bord gauche. Calé en haut, où est le numéro. */
export function cover(width: number, height: number) {
  const scale = Math.max(width / FILM.width, height / FILM.height)
  return { scale, left: (width - FILM.width * scale) / 2 }
}

/** Le film, et dans la même image le numéro en ballons : `size` est la largeur d'une case. */
export const Stage = memo(function Stage({ width, height, image, poster, time, glyphs, sheets, size }: {
  width: number; height: number; image: SharedValue<SkImage | null>; poster: SkImage | null; time: SharedValue<number>
  glyphs: Glyph[]; sheets: SkImage[] | null; size: number
}) {
  const { scale, left } = cover(width, height)
  const picture = useDerivedValue(() => {
    'worklet'
    return createPicture(canvas => {
      const paint = Skia.Paint()
      const film = image.value ?? poster
      if (film) canvas.drawImageRectOptions(film, rect(0, 0, film.width(), film.height()), rect(left, 0, FILM.width * scale, FILM.height * scale), FilterMode.Linear, MipmapMode.None, paint)
      glyphs.forEach((g, i) => {
        const sheet = sheets?.[i]
        const spot = spotAt(time.value, i)
        if (!sheet || spot.size <= 0) return
        const w = size * spot.size
        const h = w * CELL.height / CELL.width
        canvas.save()
        canvas.translate(left + spot.x * FILM.width * scale + g.x * w, spot.y * FILM.height * scale)
        canvas.rotate(spot.angle * 180 / Math.PI, 0, 0)
        const first = Math.floor(spot.frame)
        for (const [cell, alpha] of [[first, 1], [first + 1, spot.frame - first]]) {
          if (alpha <= 0) continue
          paint.setAlphaf(alpha)
          const from = rect(cell % CELL.columns * CELL.width, Math.floor(cell / CELL.columns) * CELL.height, CELL.width, CELL.height)
          canvas.drawImageRectOptions(sheet, from, rect(-w / 2, -h / 2, w, h), FilterMode.Linear, MipmapMode.None, paint)
        }
        canvas.restore()
      })
    }, { width, height })
  }, [image, poster, time, glyphs, sheets, size, width, height, scale, left])
  return (
    <Canvas style={{ width, height }} pointerEvents="none">
      <Picture picture={picture} />
    </Canvas>
  )
})
