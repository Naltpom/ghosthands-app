import { useMemo } from 'react'
import type { PanelStyle } from '../lib/prefs'
import type { SheetNotes } from '../lib/practice'
import { usePrefs } from '../lib/usePrefs'
import { usePalette } from '../ui/palette'
import type { Note } from './common/notes'
import type { Clock, Hold } from './common/useSongNow'
import { guitarSpec } from './guitar/model'
import { PITCHED, type PitchedKey } from './index'
import { cameraTrack } from './piano/model'
import { PianoStage } from './piano/PianoStage'
import { NeckStage } from './strings/NeckStage'
import { violinSpec } from './violin/model'

interface Props {
  instrument: PitchedKey
  data: SheetNotes
  notes: Note[]
  beats: number[]
  beatsPerBar: number
  clock: Clock
  hold?: Hold
  active: string[]
  viewRate: number
  width: number
  height: number
  look: PanelStyle
  /** Opacité du fond des couloirs : moins de 1 laisse voir le fond du morceau. */
  alpha?: number
}

/** Vue de jeu d'un instrument à hauteur : clavier pour le piano, manche pour la guitare et le violon. */
export function PitchedStage({ instrument, data, notes, ...rest }: Props) {
  const palette = usePalette()
  const { violinLabels } = usePrefs()
  const camera = useMemo(() => (instrument === 'piano' ? cameraTrack(notes, data.duration) : []), [instrument, notes, data.duration])
  const spec = useMemo(() => (instrument === 'guitare' ? { ...guitarSpec(notes), colors: palette.guitar } : { ...violinSpec(notes), colors: palette.violin }), [instrument, notes, palette])
  const parts = useMemo(() => PITCHED[instrument].parts.map(p => p.id), [instrument])
  if (instrument === 'piano') return <PianoStage notes={notes} camera={camera} {...rest} />
  const hands = Array.isArray(data.hands) ? (data.hands as [number, number][]) : undefined
  return <NeckStage spec={spec} notes={notes} hands={hands} parts={parts} fingers={violinLabels === 'fingers'} {...rest} />
}
