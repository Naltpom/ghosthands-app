import * as Application from 'expo-application'
import { router, useFocusEffect } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useCallback, useEffect, useState } from 'react'
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { privacyChoicesNeeded, showPrivacyChoices } from '../../ads/sdk'
import { useFeedback } from '../../feedback/ui'
import { canPlayAll } from '../../lib/access'
import { restore } from '../../lib/billing'
import { APPLE_SUBSCRIPTIONS_URL, CONTACT_EMAIL, playSubscriptionsUrl, SITE_URL } from '../../lib/config'
import { LOCALES, type Lang, type Translate } from '../../lib/i18n'
import { useSession } from '../../lib/session'
import { useT } from '../../lib/usePrefs'
import { memberVars, platformVars } from '../../members/model'
import { RING_COLORS } from '../../progress/rings'
import { useProgress } from '../../progress/store'
import { listSanctions, myProfile } from '../../social/api'
import { useMyProfile } from '../../social/live'
import { Button } from '../../ui/Button'
import { confirm } from '../../ui/dialog'
import { FollowLinks } from '../../ui/FollowLinks'
import { Icon } from '../../ui/Icon'
import { Group, Row } from '../../ui/SettingsList'
import { colors, fonts } from '../../ui/theme'
import { TopBar } from '../../ui/TopBar'

const LEGAL = ['terms', 'use', 'privacy', 'notice'] as const
const open = (url: string) => WebBrowser.openBrowserAsync(url)

function renewal(t: Translate, lang: Lang, expires: string | null, renewing?: boolean): string | null {
  if (!expires) return null
  const day = new Date(expires).toLocaleDateString(LOCALES[lang], { day: 'numeric', month: 'long', year: 'numeric' })
  return t(renewing === false ? 'settings.ends' : 'settings.renews', { day })
}

/** Son compte et ses réglages sur une seule page, ouverte par l'avatar en haut à droite. */
export default function Settings() {
  const { t, lang } = useT()
  const { user, entitlement, member, admin, signIn, signOut, reload } = useSession()
  const profile = useMyProfile()
  const giveFeedback = useFeedback()
  const [removed, setRemoved] = useState(0)
  const [adPrivacy, setAdPrivacy] = useState(false)
  useEffect(() => { privacyChoicesNeeded().then(setAdPrivacy, () => {}) }, [])
  const [note, setNote] = useState<string | null>(null)
  const ring = useProgress()?.ring
  const subscribed = canPlayAll(entitlement)

  useFocusEffect(useCallback(() => {
    if (!user) { setRemoved(0); return }
    myProfile().catch(() => {})
    listSanctions(false).then(d => setRemoved(d.unseen), () => {})
  }, [user]))

  const run = async (task: () => Promise<string | null | void>) => {
    setNote(null)
    try { setNote((await task()) ?? null) } catch (e) { setNote(e instanceof Error ? e.message : t('common.error')) }
  }
  const leave = async () => {
    const ok = await confirm({ title: t('settings.signOutTitle'), text: t('settings.signOutText'), label: t('settings.signOut'), danger: true, icon: 'logout' })
    if (ok) await run(async () => { await signOut(); router.dismissTo('/') })
  }
  const manage = () => (entitlement.source === 'web' ? open(`${SITE_URL}/account`)
    : Linking.openURL(entitlement.source === 'apple' ? APPLE_SUBSCRIPTIONS_URL : playSubscriptionsUrl(entitlement.product_id)))
  const version = [Application.nativeApplicationVersion, Application.nativeBuildVersion && `(${Application.nativeBuildVersion})`]
    .filter(Boolean).join(' ')
  const handle = profile?.handle
  const plan = t(entitlement.plan === 'creator' ? 'settings.pro' : entitlement.plan === 'player' ? 'settings.player' : 'settings.free')
  const planValue = !subscribed ? t('settings.freeHint')
    : entitlement.source === 'gift' ? t('settings.gift')
      : entitlement.source === 'web' ? t('settings.fromWeb')
        : renewal(t, lang, entitlement.expires_at, entitlement.renewing)

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title={t('settings.title')} />
      <ScrollView contentContainerStyle={styles.content}>
        {user ? (
          <View style={styles.card}>
            <View style={[styles.avatar, !!ring && { borderWidth: 3, borderColor: RING_COLORS[ring] }]}>
              <Text style={styles.avatarText}>{(handle ?? user.name ?? user.email ?? '?').slice(0, 1).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.name} numberOfLines={1}>{handle ? `@${handle}` : t('me.noHandle')}</Text>
              <Text style={styles.sub} numberOfLines={1}>{profile?.display_name ?? user.email ?? ''}</Text>
              {member && <Text style={styles.member} onPress={admin ? () => router.push('/joined') : undefined}>{t('member.row', memberVars(member, lang))}</Text>}
              {member?.platform && <Text style={styles.memberPlatform}>{t('member.platform', platformVars(member.platform, lang))}</Text>}
            </View>
            {!!entitlement.plan && <Text style={styles.pro}>{t(`tier.badge.${entitlement.plan}`)}</Text>}
          </View>
        ) : (
          <View style={[styles.card, { flexDirection: 'column', alignItems: 'stretch' }]}>
            <Text style={styles.sub}>{t('me.signedOut')}</Text>
            <Button label={t('common.signIn')} onPress={() => signIn()} />
          </View>
        )}

        {note && <Text style={styles.note} accessibilityLiveRegion="polite">{note}</Text>}

        <Group>
          <Row label={t('settings.preferences')} value={t('me.prefsHint')} onPress={() => router.push('/settings/preferences')} />
          <Row label={t('feedback.title')} value={t('feedback.row')} onPress={() => giveFeedback()} last />
        </Group>

        {!!user && !entitlement.pro && (
          <View style={{ gap: 12 }}>
            <View style={{ gap: 4 }}>
              <Text style={styles.h2} accessibilityRole="header">{t('me.offers')}</Text>
              <Text style={styles.sub}>{t('pro.sub')}</Text>
            </View>
            <Button label={t('me.seePlans')} onPress={() => router.push('/pro')} />
          </View>
        )}

        {user && (
          <Group title={t('settings.account')}>
            <Row label={t('profile.edit')} onPress={() => router.push('/profile')} />
            {!!handle && <Row label={t('me.page')} onPress={() => router.push(`/u/${handle}`)} />}
            <Row label={t('progress.title')} onPress={() => router.push('/progress')} />
            <Row label={t('home.saved')} onPress={() => router.push('/saved')} />
            <Row label={t('referral.title')} onPress={() => router.push('/invite')} />
            <Row label={t('push.title')} onPress={() => router.push('/settings/notifications')} />
            <Row label={t('settings.email')}
              value={user.password_login === false ? t('settings.googleAccount', { email: user.email ?? '' }) : user.email} />
            {user.password_login !== false && (
              <Row label={t('settings.password')} value={t('settings.passwordHint')} onPress={() => router.push('/settings/password')} />
            )}
            <Row label={t('security.title')} value={t('security.rowHint')} onPress={() => router.push('/settings/security')} />
            <Row label={t('mod.title')} value={t('mod.row')} onPress={() => router.push('/settings/moderation')}
              right={removed > 0 ? <Text style={styles.badge}>{t('mod.rowNew', { n: removed })}</Text> : undefined} last />
          </Group>
        )}

        {user && <Button kind="danger" label={t('settings.signOut')} icon={<Icon name="logout" size={20} color={colors.danger} />} onPress={leave} />}

        {admin && (
          <Group>
            <Row label={t('admin.mode')} value={t('admin.modeHint')} onPress={() => router.push('/(admin)/reports')} last />
          </Group>
        )}

        <Group title={t('settings.subscription')}>
          <Row label={plan} value={planValue} onPress={() => router.push('/pro')}
            right={subscribed ? undefined : <Text style={styles.goPro}>{t('common.goPro')}</Text>} />
          {subscribed && (
            <Row label={t('settings.manage')} onPress={manage}
              value={t(entitlement.source === 'web' ? 'settings.manageWeb' : entitlement.source === 'apple' ? 'settings.manageApple' : 'settings.manageGoogle')} />
          )}
          <Row label={t('settings.restore')} last onPress={() => run(async () => {
            if (!user && !(await signIn())) return
            await restore()
            await reload()
            return t('settings.restored')
          })} />
        </Group>

        <Group title={t('settings.about')}>
          {LEGAL.map(l => <Row key={l} label={t(`settings.${l}`)} onPress={() => open(`${SITE_URL}/legal/${l}`)} />)}
          {adPrivacy && <Row label={t('ads.privacy')} value={t('ads.privacyHint')} onPress={() => void showPrivacyChoices()} />}
          <Row label={t('settings.contact')} value={CONTACT_EMAIL} onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}`)} />
          <Row label={t('settings.version')} value={version || null} last />
        </Group>

        <FollowLinks />

        {user && (
          <Group title={t('settings.danger')}>
            <Row label={t('settings.delete')} value={t('settings.deleteHint')} danger last onPress={() => router.push('/settings/delete')} />
          </Group>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 12, gap: 16 },
  content: { gap: 24, paddingBottom: 40 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 20, backgroundColor: colors.card },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.text, fontSize: 24, fontFamily: fonts.title },
  name: { color: colors.strong, fontSize: 18, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 14, lineHeight: 20 },
  member: { color: colors.accent, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  memberPlatform: { color: colors.mute, fontSize: 13, lineHeight: 18 },
  pro: { color: colors.pro, fontWeight: '700', letterSpacing: 1 },
  note: { color: colors.text, backgroundColor: colors.line, borderRadius: 12, padding: 12, fontSize: 14 },
  badge: { color: colors.bg, backgroundColor: colors.danger, fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 999, overflow: 'hidden' },
  goPro: { color: colors.accent, fontWeight: '700' },
  h2: { color: colors.strong, fontSize: 20, fontFamily: fonts.title },
})
