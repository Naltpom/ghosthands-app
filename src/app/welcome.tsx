import { router } from 'expo-router'
import { StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { BackButton } from '../ui/BackButton'
import { Button } from '../ui/Button'
import { colors, fonts } from '../ui/theme'

const PERKS = ['welcome.perk1', 'welcome.perk2', 'welcome.perk3'] as const

/** Inscription : ouverte par l'onglet « Rejoindre » ou une action qui demande un compte. */
export default function Welcome() {
  const { t } = useT()
  const { signIn } = useSession()

  const go = async () => {
    if (await signIn()) router.back()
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
        <Button label={t('welcome.go')} onPress={() => void go()} />
        <Button label={t('welcome.later')} kind="ghost" onPress={() => router.back()} />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 16 },
  h1: { color: colors.strong, fontSize: 32, lineHeight: 36, fontFamily: fonts.title, letterSpacing: -0.5 },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 22 },
  perk: { color: colors.text, fontSize: 16, lineHeight: 22 },
})
