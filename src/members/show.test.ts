import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { unpack } from './pack.ts'
import { BOOM, END, FLAT, FPS, layout, pictureAt, spotAt, STILL, TURN } from './show.ts'

test('les chiffres sont centrés, le séparateur de milliers prend une place sans dessiner', () => {
  const { glyphs, width } = layout('1 204')
  assert.deepEqual(glyphs.map(g => g.digit), [1, 2, 0, 4])
  assert.ok(glyphs[0].x > -width / 2 && glyphs[3].x < width / 2)
  assert.deepEqual(layout('7').glyphs, [{ digit: 7, x: 0 }])
})

test('le numéro apparaît au premier coup, gonfle, et reste dans les images dessinées', () => {
  assert.equal(spotAt(2, 0).size, 0)
  assert.ok(spotAt(2.6, 0).size < spotAt(3.6, 0).size && spotAt(3.6, 0).size < spotAt(STILL, 0).size)
  assert.ok(spotAt(BOOM + 0.1, 0).frame >= FLAT)
  for (let t = 2.3; t < 20; t += 0.05) {
    const { frame } = spotAt(t, 3)
    assert.ok(frame >= 0 && frame <= FLAT + TURN - 1, `${t} ${frame}`)
  }
})

test('le rythme du film reprend sans saut et s’arrête avec le son', () => {
  assert.equal(pictureAt(0, 513), 0)
  assert.equal(pictureAt(512.5 / FPS, 513), 512)
  assert.equal(pictureAt(513.5 / FPS, 513), STILL * FPS)
  assert.equal(pictureAt(END + 5, 513), pictureAt(END, 513))
})

test('le film de l’app se découpe en images WebP', () => {
  const file = readFileSync('assets/joined/film.bin')
  const pictures = unpack(new Uint8Array(file).buffer)
  assert.equal(pictures.length, 513)
  assert.equal(pictures.reduce((sum, p) => sum + p.length, 4 * 514), file.length)
  for (const p of pictures) assert.equal(String.fromCharCode(...p.subarray(8, 12)), 'WEBP')
})
