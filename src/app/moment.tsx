import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import type { Key } from '../lib/i18n'
import { useT } from '../lib/usePrefs'
import { momentSeen, type Moment } from '../progress/api'
import { patchProgress, useProgress } from '../progress/store'
import { Button } from '../ui/Button'
import { Icon, type IconName } from '../ui/Icon'
import { SheetScreen } from '../ui/SheetScreen'
import { colors, fonts } from '../ui/theme'

const LOOK: Record<Moment['kind'], { icon: IconName; color: string; title: Key; sub: Key }> = {
  milestone: { icon: 'flame', color: colors.streak, title: 'moment.milestone', sub: 'moment.milestoneSub' },
  freeze_won: { icon: 'flame', color: colors.streak, title: 'moment.milestone', sub: 'moment.freezeWonSub' },
  freeze_used: { icon: 'snow', color: colors.frozen, title: 'moment.freezeUsed', sub: 'moment.freezeUsedSub' },
  mastered: { icon: 'star', color: colors.free, title: 'moment.mastered', sub: 'moment.masteredSub' },
}

/** Moment fort (palier de série, morceau maîtrisé, gel gagné ou posé), ouvert une fois par l'accueil ; on le ferme en le
 * tirant vers le bas. */
export default function MomentSheet() {
  const { t } = useT()
  const live = useProgress()?.moment
  const [m] = useState(live)
  useEffect(() => {
    if (!m) return router.back()
    void momentSeen(m.id).catch(() => {})
    return () => patchProgress({ moment: null })
  }, [m])
  if (!m) return null
  const look = LOOK[m.kind]
  const vars = { n: m.n ?? 0, title: m.title ?? '' }
  return (
    <SheetScreen style={styles.body}>
      <View style={[styles.badge, { borderColor: look.color }]}><Icon name={look.icon} size={56} color={look.color} /></View>
      <Text style={styles.h1} accessibilityRole="header">{t(look.title, vars)}</Text>
      <Text style={styles.sub}>{t(look.sub, vars)}</Text>
      <View style={styles.gains}>
        {m.kind === 'freeze_won' && <Text style={styles.gain}>{t('moment.plusFreeze')}</Text>}
        {m.points > 0 && <Text style={styles.gain}>{t('moment.plusPoints', { n: m.points })}</Text>}
      </View>
      <Button label={t('moment.keep')} style={{ alignSelf: 'stretch' }} onPress={() => router.back()} />
    </SheetScreen>
  )
}

const styles = StyleSheet.create({
  body: { justifyContent: 'center', alignItems: 'center', gap: 16 },
  badge: { width: 112, height: 112, borderRadius: 56, borderWidth: 2, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  h1: { color: colors.strong, fontSize: 30, fontFamily: fonts.title, textAlign: 'center' },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 21, textAlign: 'center' },
  gains: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'center' },
  gain: { color: colors.text, fontSize: 15, fontWeight: '600', backgroundColor: colors.card, paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 14, overflow: 'hidden' },
})
