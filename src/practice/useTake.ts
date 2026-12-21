import { createAudioPlayer, type AudioPlayer } from 'expo-audio'
import type { AudioRecorder } from 'react-native-audio-api'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { startRecording, stopRecording } from '../create/recorder'
import { dropFile, keepTake, loadTake, type Take } from './takes'

export const FREE_TAKE_SECONDS = 30

/** S'enregistrer en jouant : la prise démarre avec la lecture du morceau et s'arrête avec elle (ou après
 * `maxSeconds`) ; `keep` la garde sur le téléphone, sinon elle s'efface en quittant l'écran. */
export function useTake(song: string, keep: boolean, maxSeconds: number | null) {
  const [armed, setArmed] = useState(false)
  const [recording, setRecording] = useState(false)
  const [take, setTake] = useState<Take | null>(null)
  const [denied, setDenied] = useState(false)
  const rec = useRef<{ recorder: AudioRecorder; from: number; rate: number } | null>(null)
  const audio = useRef<AudioPlayer | null>(null)
  const current = useRef<Take | null>(null)
  current.current = take

  useEffect(() => {
    if (keep) void loadTake(song).then(t => t && setTake(t))
  }, [song, keep])

  const stopListening = useCallback(() => { audio.current?.remove(); audio.current = null }, [])

  useEffect(() => () => {
    stopListening()
    if (rec.current) void stopRecording(rec.current.recorder)
    if (!keep && current.current) dropFile(current.current.uri)
  }, [keep, stopListening])

  const finish = useCallback(async () => {
    const r = rec.current
    if (!r) return
    rec.current = null
    setRecording(false)
    const out = await stopRecording(r.recorder).catch(() => null)
    if (!out) return
    const next = { uri: out.uri, from: r.from, rate: r.rate }
    if (current.current && !keep) dropFile(current.current.uri)
    setTake(keep ? await keepTake(song, next).catch(() => next) : next)
  }, [keep, song])

  useEffect(() => {
    if (!recording || maxSeconds === null) return
    const timer = setTimeout(() => void finish(), maxSeconds * 1000)
    return () => clearTimeout(timer)
  }, [recording, maxSeconds, finish])

  /** À la lecture du morceau : enregistre si la prise est armée. */
  const onPlay = useCallback(async (from: number, rate: number) => {
    if (!armed || rec.current) return
    const r = await startRecording().catch(() => null)
    if (r === 'denied') { setDenied(true); setArmed(false); return }
    if (!r) return
    rec.current = { recorder: r, from, rate }
    setRecording(true)
  }, [armed])

  /** Réécoute la prise : le morceau doit repartir de `take.from` à `take.rate`. */
  const listen = useCallback((): Take | null => {
    const t = current.current
    if (!t) return null
    stopListening()
    audio.current = createAudioPlayer({ uri: t.uri })
    audio.current.play()
    return t
  }, [stopListening])

  return useMemo(() => ({ armed, setArmed, recording, take, denied, onPlay, onStop: finish, listen, stopListening }),
    [armed, recording, take, denied, onPlay, finish, listen, stopListening])
}
