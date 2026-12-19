import { AudioManager, AudioRecorder } from 'react-native-audio-api'
import { detectPitch, midiOf, OnsetDetector, rms } from './pitch'
import type { Heard } from './wait'

const RATE = 44100
const BLOCK = 2048

/** Écoute le micro : une attaque ou une nouvelle note stable (deux blocs de suite) devient un `Heard`. */
export async function listenMic(onHeard: (h: Heard) => void): Promise<(() => void) | 'denied'> {
  if ((await AudioManager.requestRecordingPermissions()) !== 'Granted') return 'denied'
  AudioManager.setSystemOptions({ ios: { category: 'playAndRecord', options: ['defaultToSpeaker', 'allowBluetoothA2DP'] } })
  await AudioManager.setAudioSessionActivity(true)
  const recorder = new AudioRecorder()
  const onset = new OnsetDetector()
  let last: number | null = null
  let candidate: number | null = null
  recorder.onAudioReady({ sampleRate: RATE, bufferLength: BLOCK, channelCount: 1 }, e => {
    const block = e.buffer.getChannelData(0)
    const hit = onset.push(rms(block))
    const hz = detectPitch(block, e.buffer.sampleRate || RATE)
    const midi = hz === null ? null : midiOf(hz)
    if (midi === null) { candidate = null; if (hit) onHeard({ hit: true }); else last = null; return }
    const stable = midi === candidate
    candidate = midi
    if (hit || (stable && midi !== last)) { last = midi; onHeard({ hit, pitch: midi }) }
  })
  const started = await recorder.start()
  if (started.status === 'error') throw new Error(started.message)
  return () => {
    recorder.clearOnAudioReady()
    void recorder.stop().finally(() => AudioManager.setSystemOptions({ ios: { category: 'playback' } }))
  }
}
