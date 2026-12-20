import { ScrollView, StyleSheet, Text, View } from 'react-native'
import type { Key } from '../lib/i18n'
import { useT } from '../lib/usePrefs'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { colors } from '../ui/theme'
import { LEVELS, nextSort, type DifficultySort } from './logic'

const TINTS = ['#34D399', '#A3E635', '#FBBF24', '#FB923C', '#F87171']

export const levelKey = (level: number) => `difficulty.${level}` as Key

/** Niveau d'un morceau : cinq barres, celles du niveau allumées. */
export function DifficultyBars({ level, label, decorative }: { level: number | null | undefined; label?: boolean; decorative?: boolean }) {
  const { t } = useT()
  if (!level) return null
  const tint = TINTS[level - 1]
  return (
    <View style={styles.bars} accessible={!decorative} importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'} accessibilityLabel={`${t('difficulty.label')} : ${t(levelKey(level))}`}>
      {LEVELS.map(l => <View key={l} style={[styles.bar, { height: 4 + l * 2 }, l <= level && { backgroundColor: tint }]} />)}
      {label && <Text style={[styles.label, { color: tint }]}>{t(levelKey(level))}</Text>}
    </View>
  )
}

interface FilterProps {
  level: number | null
  sort: DifficultySort
  onLevel: (level: number | null) => void
  onSort: (sort: DifficultySort) => void
}

/** Filtre par niveau et tri par difficulté (plus récents, plus faciles, plus difficiles), sur une ligne. */
export function DifficultyFilter({ level, sort, onLevel, onSort }: FilterProps) {
  const { t } = useT()
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}
      accessibilityLabel={t('difficulty.label')}>
      <Button label={t(`difficulty.sort.${sort}`)} kind={sort === 'none' ? 'chip' : 'chipOn'} accessibilityLabel={`${t('difficulty.sort')} : ${t(`difficulty.sort.${sort}`)}`}
        icon={<Icon name="sliders" size={16} color={sort === 'none' ? colors.mute : colors.bg} />} onPress={() => onSort(nextSort(sort))} />
      <View style={styles.sep} />
      <Button label={t('difficulty.all')} kind={level === null ? 'chipOn' : 'chip'} onPress={() => onLevel(null)} />
      {LEVELS.map(l => (
        <Button key={l} label={t(levelKey(l))} kind={level === l ? 'chipOn' : 'chip'} onPress={() => onLevel(level === l ? null : l)} />
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  bar: { width: 4, borderRadius: 1, backgroundColor: colors.line },
  label: { fontSize: 12, fontWeight: '600', marginLeft: 6 },
  scroll: { flexGrow: 0, marginHorizontal: -16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16 },
  sep: { width: 1, height: 24, backgroundColor: colors.line },
})
