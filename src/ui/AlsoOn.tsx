import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { INSTRUMENTS, isInstrument, type InstrumentKey } from '../instruments'
import { cachedCatalog, type SheetSummary } from '../lib/catalog'
import { useT } from '../lib/usePrefs'
import { Button } from './Button'
import { Icon } from './Icon'
import { colors } from './theme'

/** Partitions du même morceau pour les autres instruments. */
export function AlsoOn({ id, piece }: { id: number; piece: string }) {
  const { t } = useT()
  const [others, setOthers] = useState<(SheetSummary & { instrument: InstrumentKey })[]>([])

  useEffect(() => {
    cachedCatalog().then(all => setOthers(all.filter((s): s is SheetSummary & { instrument: InstrumentKey } =>
      s.piece_slug === piece && s.id !== id && isInstrument(s.instrument))), () => setOthers([]))
  }, [id, piece])

  if (!others.length) return null
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{t('song.alsoOn')}</Text>
      {others.map(s => (
        <Button key={s.id} kind="chip" label={t(INSTRUMENTS[s.instrument].label)} onPress={() => router.replace(`/song/${s.id}`)}
          icon={<Icon name={s.instrument} size={16} color={colors.mute} />} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  label: { color: colors.mute, fontSize: 13, fontWeight: '600' },
})
