import * as AppleAuthentication from 'expo-apple-authentication'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { appleAvailable } from '../lib/apple'
import { googleAvailable } from '../lib/google'
import { useSession, type SignInMethod } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { BackButton } from '../ui/BackButton'
import { Button } from '../ui/Button'
import { colors, fonts } from '../ui/theme'

const PERKS = ['welcome.perk1', 'welcome.perk2', 'welcome.perk3'] as const

/** Inscription : ouverte par l'avatar en haut à droite ou une action qui demande un compte. */
export default function Welcome() {
  const { t } = useT()
  const { signIn } = useSession()
  const [apple, setApple] = useState(false)
  useEffect(() => { void appleAvailable().then(setApple) }, [])

  const go = async (method: SignInMethod) => {
    if (await signIn(method)) router.back()
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={{ alignItems: 'flex-end' }}><BackButton label={t('common.close')} glyph="×" /></View>
      <View style={{ flex: 1, justifyContent: 'center', gap: 28 }}>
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
          <AppleAuthenticationButton onPress={() => void go('apple')} />
        )}
        {googleAvailable && <Button label={t('auth.google')} onPress={() => void go('google')} />}
        <Button label={t('welcome.go')} kind={apple || googleAvailable ? 'ghost' : undefined} onPress={() => void go('email')} />
        <Button label={t('welcome.later')} kind="ghost" onPress={() => router.back()} />
      </View>
    </SafeAreaView>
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
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 16 },
  h1: { color: colors.strong, fontSize: 32, lineHeight: 36, fontFamily: fonts.title, letterSpacing: -0.5 },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 22 },
  perk: { color: colors.text, fontSize: 16, lineHeight: 22 },
})
