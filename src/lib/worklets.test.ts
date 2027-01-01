import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

// Le web exécute ces fonctions telles quelles : seul un téléphone plante quand l'une d'elles n'est pas un worklet.
test('une fonction passée par useCallback ou useMemo à un hook d’animation est marquée worklet', () => {
  const wrapped = /use(?:FrameCallback|DerivedValue|AnimatedStyle|AnimatedProps|AnimatedReaction)(?:<[^(]*>)?\(\s*use(?:Callback|Memo)\([^{]*?(?:\{[^}]*\}[^{]*?)?=>\s*\{?\s*(.{0,12})/gs
  const bodies = (text: string) => [...text.matchAll(wrapped)].map(m => m[1])
  assert.equal(bodies('useFrameCallback(useCallback(({ timestamp }: FrameInfo) => {\n  if (still) return').length, 1)
  for (const file of globSync('src/**/*.{ts,tsx}')) {
    if (file.endsWith('.test.ts')) continue
    for (const body of bodies(readFileSync(file, 'utf8'))) assert.match(body, /^'worklet'/, file)
  }
})
