import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { call } from '../lib/api'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { Crowd } from '../members/Crowd'
import { memberVars } from '../members/model'
import { Button } from '../ui/Button'
import { colors, fonts } from '../ui/theme'

/** Numéro d'inscrit du compte, ouvert une fois par `useMemberWelcome`. */
export default function Joined() {
  const { t, lang } = useT()
  const live = useSession().member
  const [member] = useState(live)
  useEffect(() => {
    if (!member) return router.back()
    void call('/api/music/app/member/seen', { method: 'POST' }).catch(() => {})
  }, [member])
  if (!member) return null
  const vars = memberVars(member, lang)
  return (
    <View style={styles.screen}>
      <Crowd others={member.total - 1} />
      <SafeAreaView style={styles.content}>
        <View accessible accessibilityRole="header" accessibilityLabel={`${t('member.title')} ${vars.n} ${t('member.total', vars)}`}>
          <Text style={styles.line}>{t('member.title')}</Text>
          <Text style={[styles.number, { fontSize: Math.min(168, 600 / vars.n.length) }]} numberOfLines={1} adjustsFontSizeToFit>{vars.n}</Text>
          <Text style={styles.line}>{t('member.total', vars)}</Text>
        </View>
        <View style={{ gap: 24 }}>
          <Text style={styles.sub}>{t('member.sub')}</Text>
          <Button label={t('member.go')} onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.highway },
  content: { flex: 1, justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 36, paddingBottom: 20 },
  line: { color: colors.strong, fontSize: 24, lineHeight: 30, fontFamily: fonts.title, textAlign: 'center' },
  number: { color: colors.strong, lineHeight: 180, fontFamily: fonts.title, letterSpacing: -6, textAlign: 'center' },
  sub: { color: colors.text, fontSize: 15, lineHeight: 22, textAlign: 'center' },
})
