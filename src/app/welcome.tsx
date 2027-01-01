import * as AppleAuthentication from 'expo-apple-authentication'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { hasSession } from '../lib/api'
import { appleAvailable } from '../lib/apple'
import { googleAvailable } from '../lib/google'
import { useSession, type SignInMethod } from '../lib/session'
import { continueOnboarding } from '../onboarding/Gates'
import { useT } from '../lib/usePrefs'
import { SheetScroll } from '../ui/SheetPanel'
import { SheetScreen } from '../ui/SheetScreen'
import { Button } from '../ui/Button'
import { colors, fonts } from '../ui/theme'

const PERKS = ['welcome.perk1', 'welcome.perk2', 'welcome.perk3'] as const

/** Inscription : ouverte au lancement sans compte (`launch`), par l'avatar en haut à droite ou une
 * action qui demande un compte. */
export default function Welcome() {
  const { t } = useT()
  const { signIn } = useSession()
  const [apple, setApple] = useState(false)
  useEffect(() => { void appleAvailable().then(setApple) }, [])

  const { launch } = useLocalSearchParams<{ launch?: string }>()
  useEffect(() => () => {
    if (launch) void hasSession().then(has => { if (!has) void continueOnboarding(null, false) })
  }, [launch])

  const go = async (method: SignInMethod) => {
    if (await signIn(method)) router.back()
  }

  return (
    <SheetScreen><SheetScroll contentContainerStyle={styles.screen}>
      <View style={{ flexGrow: 1, justifyContent: 'center', gap: 28 }}>
        <View style={{ gap: 8 }}>
          <Text style={styles.h1} accessibilityRole="header">{t('welcome.title')}</Text>
          <Text style={styles.sub}>{t('welcome.sub')}</Text>
        </View>
        <View style={{ gap: 14 }}>
          {PERKS.map(p => <Text key={p} style={styles.perk}><Text style={{ color: colors.free }}>✓  </Text>{t(p)}</Text>)}
        </View>
      </View>
      <View style={{ gap: 10 }}>
        {apple && (
          <AppleAuthenticationButton onPress={() => go('apple')} />
        )}
        {googleAvailable && <Button label={t('auth.google')} onPress={() => go('google')} />}
        <Button label={t('welcome.go')} kind={apple || googleAvailable ? 'ghost' : undefined} onPress={() => go('email')} />
        <Button label={t('welcome.later')} kind="ghost" onPress={() => router.back()} />
      </View>
    </SheetScroll></SheetScreen>
  )
}

function AppleAuthenticationButton({ onPress }: { onPress: () => void }) {
  return (
    <AppleAuthentication.AppleAuthenticationButton style={styles.apple} cornerRadius={999} onPress={onPress}
      buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
      buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE} />
  )
}

const styles = StyleSheet.create({
  apple: { height: 52 },
  screen: { flexGrow: 1, gap: 16 },
  h1: { color: colors.strong, fontSize: 32, lineHeight: 36, fontFamily: fonts.title, letterSpacing: -0.5 },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 22 },
  perk: { color: colors.text, fontSize: 16, lineHeight: 22 },
})
