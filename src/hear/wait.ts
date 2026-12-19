/** Mode attente : le morceau s'arrête sur chaque note de l'élève jusqu'à ce qu'il la joue. */

export interface Target { t: number; pitches: number[] }
/** `pitch` : note MIDI entendue ; `hit` : une attaque sans hauteur (batterie). `exact` : clavier MIDI (la note
 * juste), sinon micro (le même nom de note, à l'octave près, le micro confondant souvent les octaves). */
export interface Heard { pitch?: number | null; hit?: boolean; exact?: boolean }

const CHORD = 0.04

/** Notes de l'élève groupées en accords (attaques à moins de 40 ms) ; `pitches` vide = n'importe quelle frappe. */
export function targetsOf(notes: { t: number; pitch: number | null }[]): Target[] {
  const out: Target[] = []
  for (const n of [...notes].sort((a, b) => a.t - b.t)) {
    const last = out[out.length - 1]
    if (last && n.t - last.t < CHORD) { if (n.pitch !== null && !last.pitches.includes(n.pitch)) last.pitches.push(n.pitch) }
    else out.push({ t: n.t, pitches: n.pitch === null ? [] : [n.pitch] })
  }
  return out
}

export function matches(target: Target, heard: Heard): boolean {
  if (!target.pitches.length) return !!heard.hit
  if (heard.pitch == null) return false
  const p = heard.pitch
  return target.pitches.some(x => (heard.exact ? x === p : ((x - p) % 12 + 12) % 12 === 0))
}

export class WaitMode {
  index = 0
  right = 0
  readonly targets: Target[]

  constructor(targets: Target[]) { this.targets = targets }

  /** Reprend à la première note après `t` (début, boucle ou déplacement dans le morceau). */
  seek(t: number): void {
    this.index = this.targets.findIndex(x => x.t >= t - 0.001)
    if (this.index < 0) this.index = this.targets.length
  }

  get next(): Target | null { return this.targets[this.index] ?? null }
  get done(): boolean { return this.index >= this.targets.length }

  /** true si ce qui est entendu est la note attendue : on passe à la suivante. */
  hear(heard: Heard): boolean {
    const n = this.next
    if (!n || !matches(n, heard)) return false
    this.index++
    this.right++
    return true
  }
}

const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
export const noteName = (midi: number) => `${NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`
