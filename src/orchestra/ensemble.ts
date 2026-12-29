import { FULL, volumeOf, type Mix } from '../backing/model'
import type { PlayOptions } from '../instruments/common/player'
import type { Player } from '../instruments/players'

/**
 * Pistes jouées ensemble, une par lecteur : celle de l'élève mène (horloge, métronome, parties coupées), les autres
 * l'accompagnent au volume de leur instrument. Changer de piste ne recharge aucun son.
 */
export class Ensemble {
  private mix: Mix = FULL

  /** `keys` : l'instrument de chaque lecteur. */
  constructor(readonly players: Player[], private keys: string[], private _lead = 0) {
    this.setMix(this.mix)
  }

  get lead(): number {
    return this._lead
  }

  setLead(lead: number): void {
    this._lead = lead
    this.setMix(this.mix)
  }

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

  setMix(mix: Mix): void {
    this.mix = mix
    this.players.forEach((p, i) => {
      p.setMix(mix)
      p.setVolume(i === this.lead ? 1 : volumeOf(mix, this.keys[i]) / 100)
    })
  }

  /** Avec `onLoop`, la piste de l'élève mène aussi les reprises : les autres s'arrêtent à la fin et repartent avec elle. */
  async play(opts: PlayOptions): Promise<void> {
    await Promise.all(this.players.map((p, i) => {
      if (i === this.lead) return p.play(opts)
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
