import type { SkImage } from '@shopify/react-native-skia'
import { useEffect, useState } from 'react'
import { decorFor, rideDecor, type Decor, type DecorKey } from '../game/slide/decors'
import { decoded } from '../game/slide/useImages'
import { worldArt } from '../game/slide/world'
import type { InstrumentKey } from '../instruments'
import { INSTRUMENT_SHEETS } from '../ride/art'
import { rideArt } from '../ride/draw'
import type { RideArt } from '../ride/scene'
import { reportError } from '../telemetry'
import type { FeedCard } from './types'

/** Le temps que la dernière image dessinée d'un décor quitte l'écran avant de le libérer. */
const RELEASE_MS = 1000

/** Décor de la vue parcours d'une carte ; null pour une carte montrée sur sa photo ou son fond classique. */
export function cardDecor(card: FeedCard): Decor | null {
  return (card.backdrop ?? 'ride') === 'ride' ? rideDecor(card.decor) ?? decorFor(card.id) : null
}

/** Décors décodés (environ 30 Mo chacun), partagés par les cartes qui les montrent : seuls ceux des cartes autour de
 * celle à l'écran sont gardés, pour qu'une carte soit prête avant d'arriver sans garder tout le feed en mémoire. */
const worlds = new Map<DecorKey, Promise<SkImage[]>>()
const sheets = new Map<InstrumentKey, Promise<SkImage>>()
const arts = new Map<string, Promise<RideArt>>()

function world(decor: Decor): Promise<SkImage[]> {
  let w = worlds.get(decor.key)
  if (!w) {
    w = Promise.all([decor.objects, decor.back, decor.road].map(decoded))
    w.catch(() => worlds.delete(decor.key))
    worlds.set(decor.key, w)
  }
  return w
}

function sheet(instrument: InstrumentKey): Promise<SkImage> {
  let s = sheets.get(instrument)
  if (!s) {
    s = decoded(INSTRUMENT_SHEETS[instrument])
    s.catch(() => sheets.delete(instrument))
    sheets.set(instrument, s)
  }
  return s
}

function art(instrument: InstrumentKey, decor: Decor): Promise<RideArt> {
  const id = `${decor.key}/${instrument}`
  let a = arts.get(id)
  if (!a) {
    a = Promise.all([world(decor), sheet(instrument)]).then(([[objects, back, road], s]) => rideArt(worldArt(decor, objects, back, road), s))
    a.catch(() => arts.delete(id))
    arts.set(id, a)
  }
  return a
}

/** Garde les décors des cartes autour de celle à l'écran, décode ceux qui manquent, libère les autres. */
export function keepDecors(decors: Decor[]): void {
  const wanted = new Set(decors.map(d => d.key))
  for (const d of decors) world(d).catch(reportError)
  for (const [key, w] of worlds) {
    if (wanted.has(key)) continue
    worlds.delete(key)
    for (const id of [...arts.keys()]) if (id.startsWith(`${key}/`)) arts.delete(id)
    w.then(images => setTimeout(() => images.forEach(i => i.dispose()), RELEASE_MS), () => {})
  }
}

/** Images de la vue parcours d'une carte, prises dans les décors gardés : null tant qu'elles chargent. */
export function useFeedRideArt(instrument: InstrumentKey, decor: Decor | null): RideArt | null {
  const [made, setMade] = useState<{ id: string; art: RideArt } | null>(null)
  const id = decor ? `${decor.key}/${instrument}` : null
  useEffect(() => {
    if (!decor || !id) return
    let live = true
    art(instrument, decor).then(a => { if (live) setMade({ id, art: a }) }, reportError)
    return () => { live = false }
  }, [instrument, decor, id])
  return made && made.id === id ? made.art : null
}
