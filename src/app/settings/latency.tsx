import { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { AudioContext, type AudioBuffer } from 'react-native-audio-api'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CLICKS, INTERVAL, offsetFrom } from '../../game/calibrate'
import { MAX_LATENCY_MS } from '../../lib/prefs'
import { savePrefs, usePrefs, useT } from '../../lib/usePrefs'
import { Button } from '../../ui/Button'
import { colors } from '../../ui/theme'
import { TopBar } from '../../ui/TopBar'

const CLICK_SAMPLE = require('../../../assets/drums/76.wav')
const LEAD = 0.6
type Phase = 'idle' | 'running' | 'done' | 'failed'

/** Réglage du retard son/toucher : l'élève touche en rythme sur 12 clics, la médiane de ses écarts devient le
 * décalage appliqué par le jeu. Un casque Bluetooth ajoute souvent 150 à 250 ms. */
export default function LatencySettings() {
  const { t } = useT()
  const prefs = usePrefs()
  const ctx = useRef<AudioContext | null>(null)
  const click = useRef<AudioBuffer | null>(null)
  const clicks = useRef<number[]>([])
  const taps = useRef<number[]>([])
  const [phase, setPhase] = useState<Phase>('idle')
  const [count, setCount] = useState(0)
  const [value, setValue] = useState(prefs.latencyMs ?? 0)

  useEffect(() => {
    const c = new AudioContext()
    ctx.current = c
    void c.decodeAudioData(CLICK_SAMPLE).then(b => { click.current = b })
    return () => { void c.close(); ctx.current = null }
  }, [])
  useEffect(() => { setValue(prefs.latencyMs ?? 0) }, [prefs.latencyMs])

  const start = async () => {
    const c = ctx.current
    if (!c || !click.current) return
    await c.resume()
    const t0 = c.currentTime + LEAD
    clicks.current = Array.from({ length: CLICKS }, (_, i) => t0 + i * INTERVAL)
    taps.current = []
    for (const at of clicks.current) {
      const s = c.createBufferSource()
      s.buffer = click.current
      s.connect(c.destination)
      s.start(at)
    }
    setCount(0)
    setPhase('running')
    setTimeout(() => {
      const ms = offsetFrom(clicks.current, taps.current)
      if (ms === null) { setPhase('failed'); return }
      setValue(Math.max(-MAX_LATENCY_MS, Math.min(MAX_LATENCY_MS, ms)))
      setPhase('done')
    }, (LEAD + CLICKS * INTERVAL + 0.4) * 1000)
  }

  const tap = () => {
    if (phase !== 'running' || !ctx.current) return
    taps.current.push(ctx.current.currentTime)
    setCount(n => n + 1)
  }

  const nudge = (d: number) => setValue(v => Math.max(-MAX_LATENCY_MS, Math.min(MAX_LATENCY_MS, v + d)))
  const save = () => { savePrefs({ latencyMs: value }); setPhase('idle') }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <TopBar title={t('latency.title')} />
      <Text style={styles.hint}>{t('latency.intro')}</Text>
      <Pressable onPressIn={tap} disabled={phase !== 'running'} accessibilityRole="button" accessibilityLabel={t('latency.pad')}
        style={[styles.pad, phase === 'running' && styles.padLive]}>
        <Text style={styles.padText}>{phase === 'running' ? `${count} / ${CLICKS}` : t('latency.pad')}</Text>
      </Pressable>
      {phase === 'failed' && <Text style={styles.hint} accessibilityLiveRegion="polite">{t('latency.failed')}</Text>}
      <View style={styles.result}>
        <Text style={styles.label}>{t('latency.value')}</Text>
        <View style={styles.nudges}>
          <Button label="−10" kind="chip" onPress={() => nudge(-10)} accessibilityLabel={t('latency.less')} />
          <Text style={styles.value} accessibilityLiveRegion="polite">{value} ms</Text>
          <Button label="+10" kind="chip" onPress={() => nudge(10)} accessibilityLabel={t('latency.more')} />
        </View>
        {prefs.latencyMs !== null && <Text style={styles.hint}>{t('latency.saved', { ms: prefs.latencyMs })}</Text>}
      </View>
      <View style={styles.actions}>
        <Button label={t(phase === 'idle' ? 'latency.start' : 'latency.again')} kind={phase === 'done' ? 'ghost' : 'primary'}
          disabled={phase === 'running'} onPress={() => void start()} />
        {(phase === 'done' || value !== (prefs.latencyMs ?? 0)) && <Button label={t('latency.save')} onPress={save} />}
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20, paddingTop: 12, gap: 18 },
  hint: { color: colors.mute, fontSize: 14, lineHeight: 20 },
  pad: { flex: 1, minHeight: 180, borderRadius: 24, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  padLive: { borderColor: colors.accent },
  padText: { color: colors.strong, fontSize: 22, fontWeight: '700' },
  result: { gap: 10, alignItems: 'center' },
  label: { color: colors.text, fontSize: 15, fontWeight: '600' },
  nudges: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  value: { color: colors.strong, fontSize: 28, fontWeight: '700', minWidth: 110, textAlign: 'center' },
  actions: { gap: 10, paddingBottom: 12 },
})
