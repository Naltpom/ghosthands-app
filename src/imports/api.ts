import { call } from '../lib/api'

export type ImportStatus = 'queued' | 'running' | 'done' | 'failed'
export interface ScoreImport {
  id: number
  title: string
  instrument: string
  status: ImportStatus
  error: string | null
  composition_id: number | null
  created_at: string
}
/** Fichier à envoyer : photo ou PDF d'une partition, ou enregistrement audio (`audio/*`). */
export interface Page { uri: string; name: string; type: string }

const BASE = '/api/music/app/imports'

export function startImport(pages: Page[], title: string, instrument: string): Promise<ScoreImport> {
  const form = new FormData()
  // Forme { uri, name, type } attendue par le FormData de React Native pour un fichier local.
  for (const p of pages) form.append('files', { uri: p.uri, name: p.name, type: p.type } as unknown as Blob)
  form.append('title', title)
  form.append('instrument', instrument)
  return call<ScoreImport>(BASE, { method: 'POST', body: form })
}

export const getImport = (id: number) => call<ScoreImport>(`${BASE}/${id}`)
export const listImports = () => call<{ imports: ScoreImport[] }>(BASE).then(d => d.imports)
