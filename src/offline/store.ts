import { Directory, File, Paths } from 'expo-file-system'
import type { SheetNotes } from '../lib/practice'
import { syncPlan } from './plan'

const dir = () => new Directory(Paths.document, 'offline')
const fileOf = (id: number, full: boolean) => new File(dir(), `${id}-${full ? 'full' : 'preview'}.json`)
const CATALOG = 'catalog.json'

function ensure(): Directory {
  const d = dir()
  if (!d.exists) d.create({ idempotent: true, intermediates: true })
  return d
}

/** Morceaux gardés sur le téléphone : id → morceau complet (true) ou aperçu (false), lu dans le nom du fichier. */
export function savedSongs(): Map<number, boolean> {
  const out = new Map<number, boolean>()
  if (!dir().exists) return out
  for (const f of dir().list()) {
    const m = /^(\d+)-(full|preview)\.json$/.exec(f.name)
    if (m) out.set(Number(m[1]), out.get(Number(m[1])) === true || m[2] === 'full')
  }
  return out
}

export async function readSong(id: number): Promise<SheetNotes | null> {
  for (const full of [true, false]) {
    const f = fileOf(id, full)
    if (f.exists) {
      try { return JSON.parse(await f.text()) as SheetNotes } catch {}
    }
  }
  return null
}

function write(f: File, text: string): void {
  ensure()
  if (!f.exists) f.create()
  f.write(text)
}

export function saveSong(data: SheetNotes): void {
  try {
    write(fileOf(data.id, data.full), JSON.stringify(data))
    const other = fileOf(data.id, !data.full)
    if (other.exists) other.delete()
  } catch {}
}

export function dropSong(id: number): void {
  for (const full of [true, false]) {
    try { const f = fileOf(id, full); if (f.exists) f.delete() } catch {}
  }
}

export function saveCatalog(json: string): void {
  try { write(new File(dir(), CATALOG), json) } catch {}
}

export async function readCatalog(): Promise<string | null> {
  const f = new File(dir(), CATALOG)
  return f.exists ? f.text().catch(() => null) : null
}

let syncing: Promise<void> | null = null

/** Garde les favoris sur le téléphone pour les jouer sans réseau ; un téléchargement à la fois. */
export function syncOffline(favorites: number[], playAll: boolean, fetchOne: (id: number) => Promise<SheetNotes>): Promise<void> {
  syncing ??= (async () => {
    const plan = syncPlan(favorites, savedSongs(), playAll)
    plan.drop.forEach(dropSong)
    for (const id of plan.fetch) {
      try { saveSong(await fetchOne(id)) } catch {}
    }
  })().finally(() => { syncing = null })
  return syncing
}
