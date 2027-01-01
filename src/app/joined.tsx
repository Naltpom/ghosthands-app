import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View, type ViewProps } from 'react-native'
import Animated, { useAnimatedReaction, useAnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import { scheduleOnRN } from 'react-native-worklets'
import { call } from '../lib/api'
import type { Lang } from '../lib/i18n'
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

/** Le numéro monte pendant le décompte, puis tombe à sa taille. */
function Count({ t, target, lang }: { t: SharedValue<number>; target: number; lang: Lang }) {
  const [shown, setShown] = useState(Math.round(counted(t.value) * target))
  useAnimatedReaction(() => Math.round(counted(t.value) * target), (now, before) => {
    if (now !== before) scheduleOnRN(setShown, now)
  })
  const drop = useAnimatedStyle(() => ({
    opacity: t.value < DROP ? 0.45 * ease(t.value, FIRST_BEAT, 0.2) : 1,
    transform: [{ scale: numberScale(t.value) }],
  }))
  const text = (n: number) => memberVars({ number: n, total: 0 }, lang).n
  return (
    <Animated.Text style={[styles.number, { fontSize: Math.min(168, 600 / text(target).length) }, drop]} numberOfLines={1} adjustsFontSizeToFit>
      {text(shown)}
    </Animated.Text>
  )
}

/** Numéro d'inscrit du compte, ouvert une fois par `useMemberWelcome`. */
export default function Joined() {
  const { t, lang } = useT()
  const live = useSession().member
  const [member] = useState(live)
  const { t: clock, start } = useShowClock()
  useEffect(() => {
    if (!member) return router.back()
    void call('/api/music/app/member/seen', { method: 'POST' }).catch(() => {})
  }, [member])
  if (!member) return null
  const vars = memberVars(member, lang)
  const platform = member.platform && t('member.platform', platformVars(member.platform, lang))
  return (
    <View style={styles.screen}>
      <Crowd others={member.total - 1} t={clock} onReady={start} />
      <SafeAreaView style={styles.content}>
        <View accessible accessibilityRole="header" accessibilityLabel={`${t('member.title')} ${vars.n} ${t('member.total', vars)}. ${platform ?? ''}`}>
          <Rise t={clock} at={FIRST_BEAT}><Text style={styles.line}>{t('member.title')}</Text></Rise>
          <Count t={clock} target={member.number} lang={lang} />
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
