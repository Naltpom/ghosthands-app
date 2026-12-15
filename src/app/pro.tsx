import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { restore } from '../lib/billing'
import type { Tier } from '../lib/billing'
import type { Key } from '../lib/i18n'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { BackButton } from '../ui/BackButton'
import { Offers } from '../ui/Offers'
import { colors, fonts } from '../ui/theme'

const PERKS = ['pro.perk1', 'pro.perk2', 'pro.perk3', 'pro.perk4', 'pro.perk5'] as const

const PRO_SOURCE = { google: 'pro.manageGoogle', apple: 'pro.manageApple', web: 'pro.fromWeb', gift: 'pro.gift' } as const

/** Ce qui amène à l'abonnement, pour le titre : la fenêtre s'ouvre quand on en a besoin, jamais au lancement. */
const WHY: Record<string, Key> = { create: 'pro.why.create', song: 'pro.why.song', remix: 'pro.why.remix' }
const TIER_FOR: Record<string, Tier> = { create: 'creator', remix: 'creator', song: 'player' }

export default function Pro() {
  const { why } = useLocalSearchParams<{ why?: string }>()
  const { user, entitlement, signIn, reload } = useSession()
  const { t } = useT()
  const [message, setMessage] = useState<string | null>(null)

  const restorePurchases = async () => {
    setMessage(null)
    try {
      if (!user && !(await signIn())) return
      await restore()
      await reload()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : t('common.error'))
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={{ alignItems: 'flex-end' }}><BackButton label={t('common.close')} glyph="×" /></View>
      <ScrollView contentContainerStyle={{ gap: 22, paddingBottom: 8 }}>
        <View style={{ gap: 8 }}>
          <Text style={styles.h1} accessibilityRole="header">
            {t(entitlement.pro ? 'pro.titlePro' : (why && WHY[why]) || (entitlement.plan === 'player' ? 'pro.titlePlayer' : 'pro.title'))}
          </Text>
          <Text style={styles.sub}>{t('pro.sub')}</Text>
        </View>
        <View style={{ gap: 14 }}>
          {PERKS.map(p => <Text key={p} style={styles.perk}><Text style={{ color: colors.free }}>✓  </Text>{t(p)}</Text>)}
        </View>
        {entitlement.pro
          ? <Text style={styles.sub}>{t(PRO_SOURCE[entitlement.source ?? 'google'])}</Text>
          : <Offers tier={(why && TIER_FOR[why]) || 'player'} onDone={() => router.back()} />}
        {message && <Text style={styles.error}>{message}</Text>}
      </ScrollView>
      <View style={styles.links}>
        <Text style={styles.link} onPress={() => void restorePurchases()}>{t('pro.restore')}</Text>
        {user && <Text style={styles.link} onPress={() => router.push('/settings')}>{t('pro.accountSettings')}</Text>}
        <Text style={styles.link} onPress={() => void Linking.openURL('https://music.chapote.fr/legal/terms')}>{t('pro.terms')}</Text>
        <Text style={styles.link} onPress={() => void Linking.openURL('https://music.chapote.fr/legal/privacy')}>{t('pro.privacy')}</Text>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 16 },
  h1: { color: colors.strong, fontSize: 32, lineHeight: 36, fontFamily: fonts.title, letterSpacing: -0.5 },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 22 },
  perk: { color: colors.text, fontSize: 15 },
  error: { color: colors.danger, textAlign: 'center' },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 20 },
  link: { color: colors.mute, fontSize: 13, textDecorationLine: 'underline', paddingVertical: 8 },
})
