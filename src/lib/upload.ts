import { File } from 'expo-file-system'

/** Fichier local pour un FormData : le fetch d'Expo lit les octets par `bytes()` et refuse la forme `{ uri }` de React Native. */
export function filePart(uri: string, name: string, type: string): Blob {
  return { name, type, bytes: () => new File(uri).bytes() } as unknown as Blob
}
