import type { PlayOptions } from '../instruments/common/player'
import type { Player } from '../instruments/players'

/**
 * Pistes jouées ensemble, une par lecteur : celle de l'élève mène (horloge, métronome, parties coupées), les autres
 * l'accompagnent ou se taisent. Changer de piste ne recharge aucun son.
 */
export class Ensemble {
  constructor(readonly players: Player[], public lead = 0, public backing = true) {}

  get leader(): Player {
    return this.players[this.lead]
  }

  async load(): Promise<void> {
    await Promise.all(this.players.map(p => p.load()))
  }

  get playing(): boolean {
    return this.leader.playing
  }

  songTime(): number {
    return this.leader.songTime()
  }

  clock(): { wallMs: number; song: number; rate: number } {
    return this.leader.clock()
  }

  /** Avec `onLoop`, la piste de l'élève mène aussi les reprises : les autres s'arrêtent à la fin et repartent avec elle. */
  async play(opts: PlayOptions): Promise<void> {
    await Promise.all(this.players.map((p, i) => {
      if (i === this.lead) return p.play(opts)
      if (!this.backing) return p.stop()
      return p.play({ ...opts, muted: [], metronome: false, quiet: true, loop: opts.loop && !opts.onLoop, onLoop: undefined })
    }))
  }

  stop(): void {
    for (const p of this.players) p.stop()
  }

  seek(song: number): void {
    for (const p of this.players) p.seek(song)
  }

  release(): void {
    for (const p of this.players) p.release()
  }
}
