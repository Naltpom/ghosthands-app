import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

// Le web exécute ces fonctions telles quelles : seul un téléphone plante quand l'une d'elles n'est pas un worklet.
test('une fonction passée par useCallback ou useMemo à un hook d’animation est marquée worklet', () => {
  const wrapped = /use(?:FrameCallback|DerivedValue|AnimatedStyle|AnimatedProps|AnimatedReaction)(?:<[^(]*>)?\(\s*use(?:Callback|Memo)\([^{]*?(?:\{[^}]*\}[^{]*?)?=>\s*\{?\s*(.{0,12})/gs
  let seen = 0
  for (const file of globSync('src/**/*.{ts,tsx}')) {
    for (const [, body] of readFileSync(file, 'utf8').matchAll(wrapped)) {
      seen++
      assert.match(body, /^'worklet'/, file)
    }
  }
  assert.ok(seen > 0)
})
