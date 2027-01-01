import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BOOM, FLAT, frameOf, layout, MARK, spotAt, STILL, TURN } from './show.ts'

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

test('le numéro de l’image se relit malgré la compression', () => {
  const pixels = new Uint8Array(MARK.cell * MARK.bits * 4).map((_, i) => 437 >> Math.floor(i / 4 / MARK.cell) & 1 ? 214 : 31)
  assert.equal(frameOf(pixels), 437)
})
