import { requireOptionalNativeModule, type EventSubscription } from 'expo'

interface NoteEvent { note: number; velocity: number }
interface MidiInputNative {
  start(): number
  stop(): void
  addListener(event: 'onNote', listener: (e: NoteEvent) => void): EventSubscription
  addListener(event: 'onDevices', listener: (e: { count: number }) => void): EventSubscription
}

const native = requireOptionalNativeModule<MidiInputNative>('MidiInput')

/** Écoute les claviers MIDI branchés (et ceux branchés ensuite) ; `onNote` reçoit chaque note enfoncée. Sans module
 * natif (Expo Go), rien ne se passe. */
export function listenMidi(onNote: (note: number) => void, onDevices: (count: number) => void): () => void {
  if (!native) return () => {}
  const notes = native.addListener('onNote', e => onNote(e.note))
  const devices = native.addListener('onDevices', e => onDevices(e.count))
  onDevices(native.start())
  return () => { notes.remove(); devices.remove(); native.stop() }
}
