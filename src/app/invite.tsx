import { useEffect, useState } from 'react'
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ApiError } from '../lib/api'
import { SITE_URL } from '../lib/config'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { getReferral, redeemCode, type Referral } from '../referral/api'
import { track } from '../telemetry'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { colors } from '../ui/theme'
import { TopBar } from '../ui/TopBar'

const CODE_ERRORS = ['unknown_code', 'own_code', 'already_referred', 'account_too_old'] as const

export default function InviteScreen() {
  const { t } = useT()
  const { reload } = useSession()
  const [ref, setRef] = useState<Referral | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { getReferral().then(setRef, () => {}) }, [])

  const share = () => {
    if (!ref?.code) return
    track('referral_sent')
    void Share.share({ message: t('referral.message', { code: ref.code, days: ref.reward_days, url: `${SITE_URL}/u/${ref.code}` }) })
      .catch(() => {})
  }

  const redeem = async () => {
    setBusy(true)
    setError(null)
    try {
      setRef(await redeemCode(code))
      void reload()
    } catch (e) {
      const known = e instanceof ApiError && (CODE_ERRORS as readonly string[]).includes(e.message)
      setError(t(known ? `referral.${e.message as typeof CODE_ERRORS[number]}` : 'referral.error'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <TopBar title={t('referral.title')} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.pitch}>{t('referral.pitch', { days: ref?.reward_days ?? 30 })}</Text>
        <View style={styles.card}>
          <Text style={styles.label}>{t('referral.code')}</Text>
          {ref?.code ? <Text style={styles.code} selectable>@{ref.code}</Text> : <Text style={styles.hint}>{t('referral.noCode')}</Text>}
          {!!ref && ref.invited > 0 && <Text style={styles.hint}>{t('referral.stats', { invited: ref.invited, rewarded: ref.rewarded })}</Text>}
          <Button label={t('referral.share')} onPress={share} disabled={!ref?.code} />
        </View>
        {ref?.referred_by ? <Text style={styles.done} accessibilityLiveRegion="polite">{t('referral.done', { handle: ref.referred_by })}</Text>
          : ref?.can_redeem && (
          <View style={styles.card}>
            <Text style={styles.label}>{t('referral.haveCode')}</Text>
            <Field label={t('referral.enter')} value={code} onChangeText={setCode} maxLength={40} onSubmitEditing={redeem} returnKeyType="done" />
            {!!error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
            <Button label={t('referral.redeem')} kind="ghost" onPress={redeem} disabled={busy || !code.trim()} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 18 },
  pitch: { color: colors.text, fontSize: 16, lineHeight: 23 },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 16, gap: 12, borderWidth: 1, borderColor: colors.line },
  label: { color: colors.mute, fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  code: { color: colors.strong, fontSize: 28, fontWeight: '800' },
  hint: { color: colors.mute, fontSize: 14 },
  done: { color: colors.free, fontSize: 15, lineHeight: 21 },
  error: { color: colors.danger, fontSize: 14 },
})
