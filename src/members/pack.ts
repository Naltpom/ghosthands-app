/** Découpe le film (`assets/joined/film.bin`, écrit par `tools/joined/rendu.py`) en images encore compressées. */
export function unpack(file: ArrayBuffer): Uint8Array[] {
  const head = new DataView(file)
  const count = head.getUint32(0, true)
  let from = 4 * (count + 1)
  return Array.from({ length: count }, (_, i) => {
    const size = head.getUint32(4 * (i + 1), true)
    from += size
    return new Uint8Array(file, from - size, size)
  })
}
