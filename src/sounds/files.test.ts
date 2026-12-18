import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

const ROOT = join(import.meta.dirname, '../../assets/sounds')

/** Début de la première trame MPEG, après l'éventuelle étiquette ID3. */
function firstFrame(bytes: Buffer): number {
  if (bytes.subarray(0, 3).toString('latin1') !== 'ID3') return 0
  return 10 + ((bytes[6] << 21) | (bytes[7] << 14) | (bytes[8] << 7) | bytes[9])
}

test('every sample holds audio frames (an empty MP3 stops the whole song from loading)', () => {
  const empty: string[] = []
  for (const folder of readdirSync(ROOT)) {
    for (const file of readdirSync(join(ROOT, folder))) {
      const bytes = readFileSync(join(ROOT, folder, file))
      const at = firstFrame(bytes)
      const sync = bytes[at] === 0xff && (bytes[at + 1] & 0xe0) === 0xe0
      if (!sync || bytes.length - at < 2000) empty.push(`${folder}/${file}`)
    }
  }
  assert.deepEqual(empty, [])
})
