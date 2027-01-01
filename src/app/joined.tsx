import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View, type ViewProps } from 'react-native'
import Animated, { useAnimatedReaction, useAnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import { scheduleOnRN } from 'react-native-worklets'
import { call } from '../lib/api'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { Crowd } from '../members/Crowd'
import { memberVars, platformVars } from '../members/model'
import { counted, DROP, ease, FIRST_BEAT, numberScale } from '../members/show'
import { useShowClock } from '../members/useShowClock'
import { Button } from '../ui/Button'
import { colors, fonts } from '../ui/theme'

function Rise({ t, at, style, ...props }: ViewProps & { t: SharedValue<number>; at: number }) {
  const rise = useAnimatedStyle(() => ({ opacity: ease(t.value, at, 0.5), transform: [{ translateY: 18 * (1 - ease(t.value, at, 0.5)) }] }))
  return <Animated.View style={[style, rise]} {...props} />
}

/** Numéro d'inscrit du compte, ouvert une fois par `useMemberWelcome`. */
export default function Joined() {
  const { t, lang } = useT()
  const live = useSession().member
  const [member] = useState(live)
  const { t: clock, start, still } = useShowClock()
  const target = member?.number ?? 0
  const [shown, setShown] = useState(still ? target : 0)
  useEffect(() => {
    if (!member) return router.back()
    void call('/api/music/app/member/seen', { method: 'POST' }).catch(() => {})
  }, [member])
  useAnimatedReaction(() => Math.round(counted(clock.value) * target), (now, before) => {
    if (now !== before) scheduleOnRN(setShown, now)
  })
  const drop = useAnimatedStyle(() => ({
    opacity: clock.value < DROP ? 0.45 * ease(clock.value, FIRST_BEAT, 0.2) : 1,
    transform: [{ scale: numberScale(clock.value) }],
  }))
  if (!member) return null
  const vars = memberVars(member, lang)
  const platform = member.platform && t('member.platform', platformVars(member.platform, lang))
  return (
    <View style={styles.screen}>
      <Crowd others={member.total - 1} t={clock} onReady={start} />
      <SafeAreaView style={styles.content}>
        <View accessible accessibilityRole="header" accessibilityLabel={`${t('member.title')} ${vars.n} ${t('member.total', vars)}. ${platform ?? ''}`}>
          <Rise t={clock} at={FIRST_BEAT}><Text style={styles.line}>{t('member.title')}</Text></Rise>
          <Animated.Text style={[styles.number, { fontSize: Math.min(168, 600 / vars.n.length) }, drop]} numberOfLines={1} adjustsFontSizeToFit>
            {memberVars({ number: shown, total: 0 }, lang).n}
          </Animated.Text>
          <Rise t={clock} at={DROP + 0.45}><Text style={styles.line}>{t('member.total', vars)}</Text></Rise>
          {platform && <Rise t={clock} at={DROP + 0.7}><Text style={styles.platform}>{platform}</Text></Rise>}
        </View>
        <Rise t={clock} at={DROP + 1} style={{ gap: 24 }}>
          <Text style={styles.sub}>{t('member.sub')}</Text>
          <Button label={t('member.go')} onPress={() => router.back()} />
        </Rise>
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.highway, overflow: 'hidden' },
  content: { flex: 1, justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 36, paddingBottom: 20 },
  line: { color: colors.strong, fontSize: 24, lineHeight: 30, fontFamily: fonts.title, textAlign: 'center' },
  number: { color: colors.strong, lineHeight: 180, fontFamily: fonts.title, letterSpacing: -6, textAlign: 'center' },
  platform: { color: colors.text, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8 },
  sub: { color: colors.text, fontSize: 15, lineHeight: 22, textAlign: 'center' },
})
