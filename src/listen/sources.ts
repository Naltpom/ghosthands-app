import { authHeaders } from '../lib/api'
import { fetchNotes } from '../lib/catalog'
import { toSheetNotes, type CommunityGroove } from '../lib/compose'
import { API_URL } from '../lib/config'
import { sectionsOf, type SheetNotes } from '../lib/practice'
import { getPost } from '../social/api'
import { AudioEngine, SynthEngine } from './engine'
import { CARD_SECONDS, previewStart, windowEnd } from './logic'
import type { Take } from './store'

/** Carte du catalogue : l'extrait du son de la vidéo s'il existe, sinon les notes à partir du thème. */
export async function catalogCard(sheet: { id: number; preview_audio: string | null }, playAll: boolean): Promise<Take> {
  if (sheet.preview_audio) return { engine: new AudioEngine(API_URL + sheet.preview_audio, {}, CARD_SECONDS), from: 0, to: CARD_SECONDS }
  return synthCard(await fetchNotes(sheet.id, playAll))
}

/** Fiche du catalogue : tout ce que le compte peut écouter (morceau entier, ou l'extrait). */
export async function catalogFull(data: SheetNotes): Promise<Take> {
  if (data.audio) return { engine: new AudioEngine(API_URL + data.audio, await authHeaders(), data.duration), from: 0 }
  return { engine: new SynthEngine(data), from: 0 }
}

function synthCard(data: SheetNotes): Take {
  const from = previewStart(sectionsOf(data), data.duration)
  return { engine: new SynthEngine(data), from, to: windowEnd(from, data.duration, CARD_SECONDS) }
}

/** Notes d'une publication : tout le morceau si on peut le jouer, sinon son début. */
export function postNotes(post: CommunityGroove): SheetNotes {
  return toSheetNotes({ ...post, notes: post.notes ?? post.preview_notes ?? [] })
}

export async function postCard(id: number): Promise<Take> {
  return synthCard(postNotes(await getPost(id)))
}

export async function postFull(post: CommunityGroove): Promise<Take> {
  return { engine: new SynthEngine(postNotes(post)), from: 0 }
}
