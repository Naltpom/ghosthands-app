export const QUESTIONS = ['overall', 'ease', 'sound'] as const
export type Question = (typeof QUESTIONS)[number]
export type Scores = Partial<Record<Question, number>>

/** « Google Pixel 7 · Android 15 » ; iOS ne donne pas le modèle, seulement iPhone ou iPad. */
export function deviceName(os: string, version: string | number, constants: object): string {
  const c = constants as { Manufacturer?: string; Model?: string; Release?: string; interfaceIdiom?: string }
  if (os === 'ios') return `${c.interfaceIdiom === 'pad' ? 'iPad' : 'iPhone'} · iOS ${version}`
  const maker = c.Manufacturer ? c.Manufacturer[0].toUpperCase() + c.Manufacturer.slice(1) : ''
  return `${[maker, c.Model].filter(Boolean).join(' ')} · Android ${c.Release ?? version}`.slice(0, 80)
}
