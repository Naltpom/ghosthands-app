import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import type { Draft } from '../lib/compose'
import { compositionMidi } from './midiOut'

/** Fichier .mid du morceau, ouvert dans la feuille de partage du téléphone. */
export async function exportMidi(d: Draft): Promise<void> {
  const name = `${d.title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'ghost-hands'}.mid`
  const file = new File(Paths.cache, name)
  if (file.exists) file.delete()
  file.create()
  file.write(compositionMidi(d))
  await Sharing.shareAsync(file.uri, { mimeType: 'audio/midi', UTI: 'public.midi-audio', dialogTitle: d.title })
}
