import { useRef } from 'react'
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useT } from '../../lib/usePrefs'
import { colors } from '../../ui/theme'
import { MODE } from '../modes'
import { DECORS, type Decor } from './decors'

const CARD_W = 104
const GAP = 10

/** Rangée des décors de la glissade, ouverte sur celui du morceau. */
export function DecorPicker({ current, onPick }: { current: Decor; onPick: (d: Decor) => void }) {
  const { t } = useT()
  const start = useRef(Math.max(0, DECORS.indexOf(current) * (CARD_W + GAP) - CARD_W))
  return (
    <View style={styles.box}>
      <Text style={styles.label}>{t('slide.decor')}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentOffset={{ x: start.current, y: 0 }}
        contentContainerStyle={styles.row} accessibilityRole="radiogroup">
        {DECORS.map(d => {
          const on = d.key === current.key
          return (
            <Pressable key={d.key} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={t(`slide.decor.${d.key}`)}
              onPress={() => onPick(d)} style={({ pressed }) => [styles.card, on && styles.cardOn, pressed && { opacity: 0.8 }]}>
              <Image source={d.thumb} style={styles.thumb} fadeDuration={0} accessibilityIgnoresInvertColors />
              <Text style={[styles.name, on && { color: colors.strong }]} numberOfLines={1}>{t(`slide.decor.${d.key}`)}</Text>
            </Pressable>
          )
        })}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  box: { gap: 8 },
  label: { color: colors.mute, fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  row: { gap: GAP, paddingRight: 4 },
  card: { width: CARD_W, borderRadius: 16, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.card, overflow: 'hidden' },
  cardOn: { borderColor: MODE.slide.color, backgroundColor: colors.raised },
  thumb: { width: '100%', height: 128 },
  name: { color: colors.mute, fontSize: 12, fontWeight: '700', textAlign: 'center', paddingVertical: 8, paddingHorizontal: 6 },
})
