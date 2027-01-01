import { StyleSheet, Text, View } from 'react-native'
import { useT } from '../../lib/usePrefs'
import { fonts } from '../../ui/theme'
import type { CallKey } from './calls'

const BANNER: Record<CallKey, string> = { left: '#E0601A', right: '#0E9C82', hold: '#6D4FD0', both: '#C4303A', quick: '#C4303A' }

interface Props {
  combo: number
  call: CallKey | null
  grade: { text: string; color: string; seq: number } | null
  /** Paysage : la série et le jugement passent sur les côtés, la piste reste visible. */
  wide: boolean
}

/** Grande série, annonce du prochain geste en ruban, puis le jugement du dernier toucher. */
export function SlideHud({ combo, call, grade, wide }: Props) {
  const { t } = useT()
  const side = wide && styles.side
  return (
    <View style={wide ? styles.wide : styles.box} pointerEvents="none">
      <View style={side}>
        {combo >= 2 && (
          <View style={styles.combo}>
            <Text style={styles.comboLabel}>{t('slide.combo')}</Text>
            <Text style={styles.comboValue}>{combo}</Text>
          </View>
        )}
      </View>
      {call && (
        <View style={styles.banner}>
          <View style={[styles.tail, styles.tailLeft, { backgroundColor: BANNER[call] }]} />
          <View style={[styles.tail, styles.tailRight, { backgroundColor: BANNER[call] }]} />
          <View style={[styles.ribbon, { backgroundColor: BANNER[call] }]}>
            <Text style={styles.ribbonText}>{t(`slide.call.${call}`)}</Text>
          </View>
        </View>
      )}
      <View style={side}>
        {grade && <Text key={grade.seq} style={[styles.grade, { color: grade.color }]}>{grade.text}</Text>}
      </View>
    </View>
  )
}

const shadow = { textShadowColor: 'rgba(10, 12, 40, 0.85)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 6 }

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: 8 },
  wide: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  side: { width: 140, alignItems: 'center' },
  combo: { alignItems: 'center' },
  comboLabel: { color: '#FFF8EE', fontSize: 13, fontWeight: '800', letterSpacing: 3, ...shadow },
  comboValue: { color: '#FFF8EE', fontSize: 58, lineHeight: 62, fontFamily: fonts.title, fontVariant: ['tabular-nums'], ...shadow },
  banner: { justifyContent: 'center' },
  ribbon: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 4 },
  ribbonText: { color: '#FFF8EE', fontSize: 18, fontFamily: fonts.title, letterSpacing: 0.5, textTransform: 'uppercase' },
  tail: { position: 'absolute', top: 7, width: 30, height: 30, borderRadius: 3, opacity: 0.8 },
  tailLeft: { left: -14, transform: [{ skewY: '12deg' }] },
  tailRight: { right: -14, transform: [{ skewY: '-12deg' }] },
  grade: { fontSize: 24, textAlign: 'center', fontFamily: fonts.title, letterSpacing: 0.5, ...shadow },
})
