import AsyncStorage from '@react-native-async-storage/async-storage'
import { Directory, File, Paths } from 'expo-file-system'

/** Prise de l'élève sur un morceau : fichier audio, point de départ dans le morceau et vitesse de lecture. */
export interface Take { uri: string; from: number; rate: number }

const dir = () => new Directory(Paths.document, 'takes')
const keyOf = (song: string) => `gh.take.${song}`

/** Garde la prise sur le téléphone, une par morceau : la nouvelle remplace l'ancienne. */
export async function keepTake(song: string, take: Take): Promise<Take> {
  const d = dir()
  if (!d.exists) d.create({ idempotent: true, intermediates: true })
  const old = await loadTake(song)
  const file = new File(d, `${song.replace(/[^a-z0-9-]/gi, '_')}-${Date.now()}.m4a`)
  new File(take.uri).copy(file)
  const kept = { ...take, uri: file.uri }
  await AsyncStorage.setItem(keyOf(song), JSON.stringify(kept))
  if (old) dropFile(old.uri)
  return kept
}

export async function loadTake(song: string): Promise<Take | null> {
  try {
    const t = JSON.parse((await AsyncStorage.getItem(keyOf(song))) ?? 'null') as Take | null
    return t && new File(t.uri).exists ? t : null
  } catch { return null }
}

export function dropFile(uri: string): void {
  try { const f = new File(uri); if (f.exists) f.delete() } catch {}
}
