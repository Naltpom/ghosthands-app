import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Animated, { ZoomIn } from 'react-native-reanimated'
import { call } from '../lib/api'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { memberVars } from '../members/model'
import { useMyProfile } from '../social/live'
import { Button } from '../ui/Button'
import { usePalette } from '../ui/palette'
import { SheetScroll } from '../ui/SheetPanel'
import { SheetScreen } from '../ui/SheetScreen'
import { colors, fonts } from '../ui/theme'

/** Notes de la carte : départ et longueur sur chaque couloir, en parts de la hauteur. */
const NOTES = [[0.5, 0.34], [0.12, 0.5], [0.4, 0.22], [0, 0.4]] as const

/** Numéro d'inscrit du compte, ouvert une fois par `useMemberWelcome`. */
export default function Joined() {
  const { t, lang } = useT()
  const live = useSession().member
  const [member] = useState(live)
  const handle = useMyProfile()?.handle
  const { limbs } = usePalette()
  useEffect(() => {
    if (!member) return router.back()
    void call('/api/music/app/member/seen', { method: 'POST' }).catch(() => {})
  }, [member])
  if (!member) return null
  const vars = memberVars(member, lang)
  return (
    <SheetScreen>
      <SheetScroll contentContainerStyle={styles.body}>
        <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.pass} accessible accessibilityLabel={t('member.row', vars)}>
          <View style={styles.slot} />
          <Text style={styles.brand}>Ghost Hands</Text>
          <View style={styles.middle}>
            <Text style={styles.kicker}>{t('member.pass')}</Text>
            <Text style={styles.number} numberOfLines={1} adjustsFontSizeToFit>{vars.n}</Text>
            {!!handle && <Text style={styles.handle} numberOfLines={1}>@{handle}</Text>}
          </View>
          <View style={styles.lanes}>
            {Object.values(limbs).map((color, i) => (
              <View key={i} style={styles.lane}>
                <View style={[styles.note, { backgroundColor: color, top: `${NOTES[i][0] * 100}%`, height: `${NOTES[i][1] * 100}%` }]} />
              </View>
            ))}
          </View>
        </Animated.View>
        <View style={{ gap: 8 }}>
          <Text style={styles.h1} accessibilityRole="header">{t('member.title', vars)}</Text>
          <Text style={styles.sub}>{t('member.sub', vars)}</Text>
        </View>
      </SheetScroll>
      <Button label={t('member.go')} onPress={() => router.back()} />
    </SheetScreen>
  )
}

const styles = StyleSheet.create({
  body: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 28, paddingVertical: 12 },
  pass: { width: 240, height: 340, borderRadius: 24, backgroundColor: colors.raised, borderWidth: 1, borderColor: colors.border,
    alignItems: 'center', paddingTop: 16, overflow: 'hidden' },
  slot: { width: 56, height: 10, borderRadius: 5, backgroundColor: colors.bg },
  brand: { color: colors.strong, fontSize: 18, fontFamily: fonts.title, marginTop: 14 },
  middle: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  kicker: { color: colors.mute, fontSize: 14 },
  number: { color: colors.strong, fontSize: 88, lineHeight: 96, fontFamily: fonts.title, letterSpacing: -2 },
  handle: { color: colors.mute, fontSize: 15 },
  lanes: { flexDirection: 'row', alignSelf: 'stretch', height: 88, backgroundColor: colors.highway },
  lane: { flex: 1, borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.line, paddingHorizontal: 10 },
  note: { position: 'absolute', left: 10, right: 10, borderRadius: 8 },
  h1: { color: colors.strong, fontSize: 28, lineHeight: 32, fontFamily: fonts.title, textAlign: 'center', letterSpacing: -0.5 },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 22, textAlign: 'center' },
})
