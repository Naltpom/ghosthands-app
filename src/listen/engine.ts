import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio'
import { isPitched, PITCHED } from '../instruments'
import { createPlayer, type Player } from '../instruments/players'
import { beatTimes, buildHits, type SheetNotes } from '../lib/practice'
import { loadPrefs } from '../lib/usePrefs'

/** Ce qui joue un morceau pour l'écoute : le son de la vidéo, ou les notes rejouées par les échantillons de l'app. */
export interface Engine {
  load(): Promise<void>
  play(from: number, to: number): void
  pause(): void
  position(): number
  duration(): number
  release(): void
}

let modeSet = false

/** Fichier MP3 lu en flux (expo-audio) : rien n'est décodé en mémoire d'un coup. */
export class AudioEngine implements Engine {
  private player: AudioPlayer
  private to = Infinity
  private released = false

  constructor(uri: string, headers: Record<string, string>, private fallback: number) {
    this.player = createAudioPlayer({ uri, headers }, { updateInterval: 250 })
  }

  async load(): Promise<void> {
    if (!modeSet) {
      modeSet = true
      await setAudioModeAsync({ playsInSilentMode: true }).catch(() => {})
    }
    if (this.player.isLoaded) return
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => { sub.remove(); reject(new Error('timeout')) }, 15000)
      const sub = this.player.addListener('playbackStatusUpdate', s => {
        if (!s.isLoaded) return
        clearTimeout(timer)
        sub.remove()
        resolve()
      })
    })
  }

  play(from: number, to: number): void {
    this.to = to
    void this.player.seekTo(from).then(() => { if (!this.released) this.player.play() })
  }

  pause(): void {
    this.player.pause()
  }

  position(): number {
    return Math.min(this.player.currentTime, this.to)
  }

  duration(): number {
    return this.player.duration > 0 ? this.player.duration : this.fallback
  }

  /** `remove` seul ne coupe pas toujours un son en cours : on le met en pause d'abord. */
  release(): void {
    this.released = true
    this.player.pause()
    this.player.remove()
  }
}

/** Notes du morceau jouées comme dans le lecteur, sans métronome. */
export class SynthEngine implements Engine {
  private player: Player

  constructor(private data: SheetNotes) {
    const key = isPitched(data.instrument) ? data.instrument : null
    const notes = key ? PITCHED[key].notes(data.notes) : []
    this.player = createPlayer(key, data, notes, key ? [] : buildHits(data.notes), beatTimes(data))
    void loadPrefs().then(p => this.player.setMix(p))
  }

  load(): Promise<void> {
    return this.player.load()
  }

  play(from: number, to: number): void {
    void this.player.play({ from, loopStart: 0, to, rate: 1, muted: [], metronome: false, loop: false })
  }

  pause(): void {
    this.player.stop()
  }

  position(): number {
    return this.player.songTime()
  }

  duration(): number {
    return this.data.duration
  }

  release(): void {
    this.player.release()
  }
}
