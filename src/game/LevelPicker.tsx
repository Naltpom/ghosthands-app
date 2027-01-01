import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { GAME_SCREENS } from '../lib/prefs'
import { savePrefs, usePrefs, useT } from '../lib/usePrefs'
import { Icon } from '../ui/Icon'
import { colors } from '../ui/theme'
import { isSlide, SLIDES, switchTo, TILES, type Level } from './model'

interface Props { level: Level; onPick: (level: Level) => void }

/** Choix du jeu, tuiles ou glisse ; la difficulté choisie est gardée d'un jeu à l'autre. */
export function GameSwitch({ level, onPick }: Props) {
  const { t } = useT()
  return (
    <View style={styles.switch} accessibilityRole="radiogroup">
      {([false, true] as const).map(slide => {
        const on = isSlide(level) === slide
        return (
          <Pressable key={String(slide)} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => onPick(switchTo(level, slide))}
            style={({ pressed }) => [styles.game, on && styles.on, pressed && { opacity: 0.8 }]}>
            <Icon name={slide ? 'slide' : 'columns'} size={20} color={on ? colors.bg : colors.mute} />
            <Text style={[styles.gameText, on && styles.textOn]}>{t(slide ? 'game.slide' : 'game.tiles')}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

/** Sens de l'écran pendant les parties, retenu pour tous les morceaux. */
export function ScreenSwitch() {
  const { t } = useT()
  const { gameScreen } = usePrefs()
  return (
    <View style={styles.screen} accessibilityRole="radiogroup" accessibilityLabel={t('game.screen')}>
      <Text style={styles.screenLabel}>{t('game.screen')}</Text>
      {GAME_SCREENS.map(s => {
        const on = s === gameScreen
        return (
          <Pressable key={s} accessibilityRole="radio" accessibilityLabel={t(`game.screen.${s}`)} accessibilityState={{ checked: on }}
            onPress={() => savePrefs({ gameScreen: s })} style={({ pressed }) => [styles.screenTab, on && styles.screenOn, pressed && { opacity: 0.8 }]}>
            <Icon name={s} size={20} color={on ? colors.accent : colors.mute} />
            <Text style={[styles.screenText, on && { color: colors.strong }]}>{t(`game.screen.${s}`)}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

/** Choix du jeu puis du niveau, pour les classements. */
export function LevelTabs({ level, onPick }: Props) {
  const { t } = useT()
  return (
    <View style={{ gap: 10 }}>
      <GameSwitch level={level} onPick={onPick} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6 }}>
        {(isSlide(level) ? SLIDES : TILES).map((l, i) => (
          <Pressable key={l} accessibilityRole="tab" accessibilityState={{ selected: l === level }} onPress={() => onPick(l)}
            style={[styles.tab, l === level && styles.on]}>
            <Text style={[styles.tabText, l === level && styles.textOn]}>{t(`game.level.${TILES[i]}`)}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  switch: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 26, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  game: { flex: 1, flexDirection: 'row', gap: 8, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  gameText: { color: colors.mute, fontSize: 16, fontWeight: '700' },
  screen: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  screenLabel: { flex: 1, color: colors.mute, fontSize: 14 },
  screenTab: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1.5, borderColor: colors.line },
  screenOn: { borderColor: colors.accent, backgroundColor: colors.raised },
  screenText: { color: colors.mute, fontSize: 14, fontWeight: '700' },
  tab: { height: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1.5, borderColor: colors.border, justifyContent: 'center' },
  tabText: { color: colors.mute, fontSize: 14, fontWeight: '700' },
  on: { backgroundColor: colors.text, borderColor: colors.text },
  textOn: { color: colors.bg },
})
