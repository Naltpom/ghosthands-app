import { useState } from 'react'
import { StyleSheet, Switch, Text, View } from 'react-native'
import { SheetScroll } from '../ui/SheetPanel'
import { INSTRUMENT_KEYS, INSTRUMENTS } from '../instruments'
import { useT } from '../lib/usePrefs'
import { DifficultyBars, levelKey } from '../listen/Difficulty'
import { LEVELS } from '../listen/logic'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { ModalSheet } from '../ui/ModalSheet'
import { colors, fonts } from '../ui/theme'
import { NO_FILTERS, SORTS, SOURCES, STYLES, TEMPOS, toggleLevel, type Filters } from './filters'

interface Props {
  open: boolean
  filters: Filters
  signedIn: boolean
  total: number | null
  onChange: (f: Filters) => void
  onClose: () => void
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.wrap}>{children}</View>
    </View>
  )
}

/** Filtres de la bibliothèque : chaque choix s'applique tout de suite à la liste derrière. */
export function FiltersSheet({ open, filters: f, signedIn, total, onChange, onClose }: Props) {
  const { t } = useT()
  const set = (patch: Partial<Filters>) => onChange({ ...f, ...patch })
  const chip = (on: boolean) => (on ? 'chipOn' : 'chip')
  const [allStyles, setAllStyles] = useState(false)
  const styleKeys = allStyles ? STYLES : STYLES.slice(0, 11)
  return (
    <ModalSheet open={open} onClose={onClose} head={<Text style={styles.title} accessibilityRole="header">{t('library.filters')}</Text>}>
      <SheetScroll contentContainerStyle={styles.body}>
        <Group label={t('library.instrument')}>
          <Button label={t('library.allInstruments')} kind={chip(f.instrument === null)} onPress={() => set({ instrument: null })} />
          {INSTRUMENT_KEYS.map(k => (
            <Button key={k} label={t(INSTRUMENTS[k].label)} kind={chip(f.instrument === k)} onPress={() => set({ instrument: k })}
              icon={<Icon name={k} size={16} color={f.instrument === k ? colors.bg : colors.mute} />} />
          ))}
        </Group>
        <Group label={t('library.source')}>
          {SOURCES.map(s => <Button key={s} label={t(`library.source.${s}`)} kind={chip(f.source === s)} onPress={() => set({ source: s })} />)}
        </Group>
        <Group label={t('library.level')}>
          {LEVELS.map(l => <Button key={l} label={t(levelKey(l))} kind={chip(f.levels.includes(l))} icon={<DifficultyBars level={l} decorative />}
            onPress={() => set({ levels: toggleLevel(f.levels, l) })} />)}
        </Group>
        <Group label={t('library.tempo')}>
          {TEMPOS.map(x => <Button key={x} label={t(`library.tempo.${x}`)} kind={chip(f.tempo === x)} onPress={() => set({ tempo: f.tempo === x ? null : x })} />)}
        </Group>
        <Group label={t('library.style')}>
          {styleKeys.map(x => <Button key={x} label={t(`style.${x}`)} kind={chip(f.style === x)} onPress={() => set({ style: f.style === x ? null : x })} />)}
          {!allStyles && <Button label={t('library.moreStyles')} kind="ghost" onPress={() => setAllStyles(true)} />}
        </Group>
        <Group label={t('library.sort')}>
          {SORTS.map(s => <Button key={s} label={t(`library.sort.${s}`)} kind={chip(f.sort === s)} onPress={() => set({ sort: s })} />)}
        </Group>
        {signedIn && (
          <View style={styles.toggle}>
            <Text style={styles.toggleText}>{t('library.saved')}</Text>
            <Switch value={f.saved} onValueChange={saved => set({ saved })} accessibilityLabel={t('library.saved')}
              trackColor={{ false: colors.border, true: colors.accent }} thumbColor={colors.strong} />
          </View>
        )}
        <View style={styles.actions}>
          <Button label={t('library.clear')} kind="ghost" style={{ flex: 1 }} onPress={() => onChange(NO_FILTERS)} />
          <Button label={total === null ? t('library.show') : t('library.showN', { n: total })} style={{ flex: 1 }} onPress={onClose} />
        </View>
      </SheetScroll>
    </ModalSheet>
  )
}

const styles = StyleSheet.create({
  title: { color: colors.strong, fontSize: 18, fontFamily: fonts.title },
  body: { gap: 20, paddingBottom: 8 },
  group: { gap: 10 },
  label: { color: colors.mute, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 },
  toggleText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 10 },
})
