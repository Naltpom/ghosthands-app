import { router } from 'expo-router'
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { INSTRUMENT_KEYS, INSTRUMENTS } from '../../instruments'
import { LANG_NAMES } from '../../lib/i18n'
import { BACKDROPS, LANG_PREFS, styleOf, TEMPOS, VISUAL_STYLES } from '../../lib/prefs'
import { savePrefs, usePrefs, useT } from '../../lib/usePrefs'
import { Button } from '../../ui/Button'
import { Group, listStyles as s, Row } from '../../ui/SettingsList'
import { colors } from '../../ui/theme'
import { WidgetRow } from '../../widget/WidgetRow'
import { TopBar } from '../../ui/TopBar'

const toggle = (value: boolean, onChange: (v: boolean) => void, label: string) => (
  <Switch value={value} onValueChange={onChange} accessibilityLabel={label} trackColor={{ true: colors.accent, false: colors.border }}
    thumbColor={colors.strong} />
)

/** Préférences de jeu, gardées sur le téléphone. */
export default function Preferences() {
  const prefs = usePrefs()
  const { t } = useT()
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title={t('settings.preferences')} />
      <ScrollView contentContainerStyle={{ gap: 24, paddingBottom: 40 }}>
        <Group>
          <View style={[s.row, s.rowLine, s.stack]}>
            <Text style={s.rowLabel}>{t('settings.language')}</Text>
            <View style={s.chips} accessibilityRole="radiogroup">
              {LANG_PREFS.map(l => (
                <Button key={l} label={l === 'system' ? t('settings.langSystem') : LANG_NAMES[l]} kind={prefs.lang === l ? 'chipOn' : 'chip'}
                  style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => savePrefs({ lang: l })} />
              ))}
            </View>
          </View>
          <Row label={t('settings.metronome')} value={t('settings.metronomeHint')}
            right={toggle(prefs.metronome, v => savePrefs({ metronome: v }), t('settings.metronomeLabel'))} />
          <Row label={t('settings.countIn')} value={t('settings.countInHint')}
            right={toggle(prefs.countIn, v => savePrefs({ countIn: v }), t('settings.countIn'))} />
          <Row label={t('settings.colorBlind')} value={t('settings.colorBlindHint')}
            right={toggle(prefs.colorBlind, v => savePrefs({ colorBlind: v }), t('settings.colorBlind'))} />
          <View style={[s.row, s.rowLine, s.stack]}>
            <View>
              <Text style={s.rowLabel}>{t('settings.backdrop')}</Text>
              <Text style={s.rowValue}>{t('settings.backdropHint')}</Text>
            </View>
            <View style={s.chips} accessibilityRole="radiogroup">
              {BACKDROPS.map(b => (
                <Button key={b} label={t(`settings.backdrop.${b}`)} kind={prefs.backdrop === b ? 'chipOn' : 'chip'}
                  style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => savePrefs({ backdrop: b })} />
              ))}
            </View>
          </View>
          {INSTRUMENT_KEYS.map(key => (
            <View key={key} style={[s.row, s.rowLine, s.stack]}>
              <View>
                <Text style={s.rowLabel}>{t('settings.instrumentStyle', { name: t(INSTRUMENTS[key].label) })}</Text>
                <Text style={s.rowValue}>{t('settings.instrumentStyleHint')}</Text>
              </View>
              <View style={s.chips} accessibilityRole="radiogroup">
                {VISUAL_STYLES.map(v => (
                  <Button key={v} label={t(INSTRUMENTS[key].styles[v - 1])} kind={styleOf(prefs, key) === v ? 'chipOn' : 'chip'}
                    style={{ flex: 1 }} onPress={() => savePrefs({ styles: { ...prefs.styles, [key]: v } })} />
                ))}
              </View>
            </View>
          ))}
          <WidgetRow />
          <Row label={t('latency.title')} value={t('latency.row')} onPress={() => router.push('/settings/latency')}
            right={<Text style={s.rowValue}>{prefs.latencyMs ?? 0} ms</Text>} />
          <View style={[s.row, s.stack]}>
            <View>
              <Text style={s.rowLabel}>{t('settings.tempo')}</Text>
              <Text style={s.rowValue}>{t('settings.tempoHint')}</Text>
            </View>
            <View style={s.chips} accessibilityRole="radiogroup">
              {TEMPOS.map(p => (
                <Button key={p} label={`${p}%`} kind={prefs.tempo === p ? 'chipOn' : 'chip'} style={{ flex: 1 }} onPress={() => savePrefs({ tempo: p })} />
              ))}
            </View>
          </View>
        </Group>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20, paddingTop: 12, gap: 16 },
})
