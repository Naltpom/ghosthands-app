import { StyleSheet, Text, View } from 'react-native'
import { MAX_PCT, MIN_PCT, PCT_STEP } from '../lib/practice'
import { useT } from '../lib/usePrefs'
import { Slider } from './Slider'
import { colors } from './theme'

interface Props {
  pct: number
  /** Appelé au lâcher du doigt : relancer le son à chaque pas couperait la lecture. */
  onChange: (pct: number) => void
  /** Pourcentage affiché pendant le glissement. */
  onPreview?: (pct: number) => void
}

const ORIGINAL = `${((100 - MIN_PCT) / (MAX_PCT - MIN_PCT)) * 100}%` as const

/** Barre du tempo, de MIN_PCT à MAX_PCT du tempo d'origine, avec un repère à 100 %. */
export function TempoBar({ pct, onChange, onPreview }: Props) {
  const { t } = useT()
  return (
    <View style={styles.wrap}>
      <Slider label={t('play.tempo')} value={pct} min={MIN_PCT} max={MAX_PCT} step={PCT_STEP} mark={100} onChange={onChange} onPreview={onPreview} />
      <View style={styles.scale}>
        <Text style={styles.tick}>{MIN_PCT}%</Text>
        <Text style={[styles.tick, styles.center, { left: ORIGINAL }]}>100%</Text>
        <Text style={styles.tick}>{MAX_PCT}%</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: 2 },
  scale: { flexDirection: 'row', justifyContent: 'space-between' },
  tick: { color: colors.mute, fontSize: 12, fontVariant: ['tabular-nums'] },
  center: { position: 'absolute', width: 40, marginLeft: -20, textAlign: 'center' },
})
