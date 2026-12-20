import * as Application from 'expo-application'
import { router, useFocusEffect } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useCallback, useState, type ReactNode } from 'react'
import { Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { restore } from '../../lib/billing'
import { APPLE_SUBSCRIPTIONS_URL, CONTACT_EMAIL, playSubscriptionsUrl, SITE_URL } from '../../lib/config'
import { LANG_NAMES, LOCALES, type Lang, type Translate } from '../../lib/i18n'
import { INSTRUMENT_KEYS, INSTRUMENTS } from '../../instruments'
import { LANG_PREFS, styleOf, TEMPOS, VISUAL_STYLES } from '../../lib/prefs'
import { canPlayAll } from '../../lib/access'
import { useSession } from '../../lib/session'
import { savePrefs, usePrefs, useT } from '../../lib/usePrefs'
import { listSanctions } from '../../social/api'
import { Button } from '../../ui/Button'
import { colors } from '../../ui/theme'
import { TopBar } from '../../ui/TopBar'

const LEGAL = ['terms', 'use', 'privacy', 'notice'] as const

const open = (url: string) => void WebBrowser.openBrowserAsync(url)

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.groupTitle} accessibilityRole="header">{title}</Text>
      <View style={styles.group}>{children}</View>
    </View>
  )
}

function Row({ label, value, onPress, danger, last, right }: {
  label: string; value?: string | null; onPress?: () => void; danger?: boolean; last?: boolean; right?: ReactNode
}) {
  const body = (
    <>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[styles.rowLabel, danger && { color: colors.danger }]}>{label}</Text>
        {!!value && <Text style={styles.rowValue} numberOfLines={1}>{value}</Text>}
      </View>
      {right ?? (onPress && <Text style={styles.chevron}>›</Text>)}
    </>
  )
  const style = [styles.row, !last && styles.rowLine]
  return onPress
    ? <Pressable accessibilityRole="button" accessibilityHint={value ?? undefined} onPress={onPress}
        style={({ pressed }) => [style, pressed && { backgroundColor: colors.line }]}>{body}</Pressable>
    : <View style={style}>{body}</View>
}

function renewal(t: Translate, lang: Lang, expires: string | null, renewing?: boolean): string | null {
  if (!expires) return null
  const day = new Date(expires).toLocaleDateString(LOCALES[lang], { day: 'numeric', month: 'long', year: 'numeric' })
  return t(renewing === false ? 'settings.ends' : 'settings.renews', { day })
}

export default function Settings() {
  const { user, entitlement, admin, signIn, signOut, reload } = useSession()
  const subscribed = canPlayAll(entitlement)
  const prefs = usePrefs()
  const { t, lang } = useT()
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [removed, setRemoved] = useState(0)

  useFocusEffect(useCallback(() => {
    if (user) listSanctions(false).then(d => setRemoved(d.unseen), () => {})
  }, [user]))

  const run = async (task: () => Promise<string | null | void>) => {
    if (busy) return
    setBusy(true)
    setNote(null)
    try { setNote((await task()) ?? null) } catch (e) { setNote(e instanceof Error ? e.message : t('common.error')) } finally { setBusy(false) }
  }

  const manage = () => (entitlement.source === 'web' ? open(`${SITE_URL}/account`)
    : void Linking.openURL(entitlement.source === 'apple' ? APPLE_SUBSCRIPTIONS_URL : playSubscriptionsUrl(entitlement.product_id)))
  const version = [Application.nativeApplicationVersion, Application.nativeBuildVersion && `(${Application.nativeBuildVersion})`].filter(Boolean).join(' ')

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title={t('settings.title')} />
      <ScrollView contentContainerStyle={styles.content}>
        {user ? (
          <View style={styles.profile}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{(user.name || user.email || '?').slice(0, 1).toUpperCase()}</Text></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.name} numberOfLines={1}>{user.name || t('settings.yourAccount')}</Text>
              <Text style={styles.rowValue} numberOfLines={1}>{user.email}</Text>
            </View>
            {!!entitlement.plan && <Text style={styles.pro}>{t(`tier.badge.${entitlement.plan}`)}</Text>}
          </View>
        ) : (
          <View style={styles.signedOut}>
            <Text style={styles.rowLabel}>{t('settings.signInText')}</Text>
            <Button label={t(busy ? 'common.wait' : 'common.signIn')} disabled={busy} onPress={() => void run(async () => { await signIn() })} />
          </View>
        )}

        {note && <Text style={styles.note} accessibilityLiveRegion="polite">{note}</Text>}

        {user && (
          <Group title={t('settings.account')}>
            <Row label={t('profile.title')} value={t('profile.intro')} onPress={() => router.push('/profile')} />
            <Row label={t('settings.email')} value={user.password_login === false ? t('settings.googleAccount', { email: user.email ?? '' }) : user.email} />
            {user.password_login !== false && <Row label={t('settings.password')} value={t('settings.passwordHint')} onPress={() => router.push('/settings/password')} />}
            <Row label={t('security.title')} value={t('security.rowHint')} onPress={() => router.push('/settings/security')} />
            <Row label={t('mod.title')} value={t('mod.row')} onPress={() => router.push('/settings/moderation')}
              right={removed > 0 ? <Text style={styles.badge}>{t('mod.rowNew', { n: removed })}</Text> : undefined} />
            <Row label={t('settings.signOut')} onPress={() => void run(signOut)} last />
          </Group>
        )}

        {admin && (
          <Group title={t('admin.mode')}>
            <Row label={t('admin.mode')} value={t('admin.modeHint')} onPress={() => router.push('/(admin)/reports')} last />
          </Group>
        )}

        <Group title={t('settings.subscription')}>
          <Row label={t(entitlement.plan === 'creator' ? 'settings.pro' : entitlement.plan === 'player' ? 'settings.player' : 'settings.free')}
            value={subscribed ? (entitlement.source === 'gift' ? t('settings.gift') : entitlement.source === 'web' ? t('settings.fromWeb') : renewal(t, lang, entitlement.expires_at, entitlement.renewing)) : t('settings.freeHint')}
            onPress={() => router.push('/pro')} right={subscribed ? undefined : <Text style={styles.goPro}>{t('common.goPro')}</Text>} />
          {subscribed && <Row label={t('settings.manage')} value={t(entitlement.source === 'web' ? 'settings.manageWeb' : entitlement.source === 'apple' ? 'settings.manageApple' : 'settings.manageGoogle')} onPress={manage} />}
          <Row label={t('settings.restore')} last onPress={() => void run(async () => {
            if (!user && !(await signIn())) return
            await restore()
            await reload()
            return t('settings.restored')
          })} />
        </Group>

        <Group title={t('settings.preferences')}>
          <View style={[styles.row, styles.rowLine, styles.stack]}>
            <Text style={styles.rowLabel}>{t('settings.language')}</Text>
            <View style={styles.chips} accessibilityRole="radiogroup">
              {LANG_PREFS.map(l => (
                <Button key={l} label={l === 'system' ? t('settings.langSystem') : LANG_NAMES[l]} kind={prefs.lang === l ? 'chipOn' : 'chip'}
                  style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => savePrefs({ lang: l })} />
              ))}
            </View>
          </View>
          <Row label={t('settings.metronome')} value={t('settings.metronomeHint')} right={
            <Switch value={prefs.metronome} onValueChange={v => savePrefs({ metronome: v })} accessibilityLabel={t('settings.metronomeLabel')}
              trackColor={{ true: colors.accent, false: colors.border }} thumbColor={colors.strong} />} />
          <Row label={t('settings.countIn')} value={t('settings.countInHint')} right={
            <Switch value={prefs.countIn} onValueChange={v => savePrefs({ countIn: v })} accessibilityLabel={t('settings.countIn')}
              trackColor={{ true: colors.accent, false: colors.border }} thumbColor={colors.strong} />} />
          <Row label={t('settings.colorBlind')} value={t('settings.colorBlindHint')} right={
            <Switch value={prefs.colorBlind} onValueChange={v => savePrefs({ colorBlind: v })} accessibilityLabel={t('settings.colorBlind')}
              trackColor={{ true: colors.accent, false: colors.border }} thumbColor={colors.strong} />} />
          {INSTRUMENT_KEYS.map(key => (
            <View key={key} style={[styles.row, styles.rowLine, styles.stack]}>
              <View>
                <Text style={styles.rowLabel}>{t('settings.instrumentStyle', { name: t(INSTRUMENTS[key].label) })}</Text>
                <Text style={styles.rowValue}>{t('settings.instrumentStyleHint')}</Text>
              </View>
              <View style={styles.chips} accessibilityRole="radiogroup">
                {VISUAL_STYLES.map(v => (
                  <Button key={v} label={t(INSTRUMENTS[key].styles[v - 1])} kind={styleOf(prefs, key) === v ? 'chipOn' : 'chip'}
                    style={{ flex: 1 }} onPress={() => savePrefs({ styles: { ...prefs.styles, [key]: v } })} />
                ))}
              </View>
            </View>
          ))}
          <Row label={t('latency.title')} value={t('latency.row')} onPress={() => router.push('/settings/latency')}
            right={<Text style={styles.rowValue}>{prefs.latencyMs ?? 0} ms</Text>} />
          <View style={[styles.row, styles.stack]}>
            <View>
              <Text style={styles.rowLabel}>{t('settings.tempo')}</Text>
              <Text style={styles.rowValue}>{t('settings.tempoHint')}</Text>
            </View>
            <View style={styles.chips} accessibilityRole="radiogroup">
              {TEMPOS.map(t => (
                <Button key={t} label={`${t}%`} kind={prefs.tempo === t ? 'chipOn' : 'chip'} style={{ flex: 1 }}
                  onPress={() => savePrefs({ tempo: t })} />
              ))}
            </View>
          </View>
        </Group>

        <Group title={t('settings.about')}>
          {LEGAL.map(l => <Row key={l} label={t(`settings.${l}`)} onPress={() => open(`${SITE_URL}/legal/${l}`)} />)}
          <Row label={t('settings.contact')} value={CONTACT_EMAIL} onPress={() => void Linking.openURL(`mailto:${CONTACT_EMAIL}`)} />
          <Row label={t('settings.version')} value={version || null} last />
        </Group>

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
  badge: { color: colors.bg, backgroundColor: colors.danger, fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20, paddingTop: 12, gap: 16 },
  content: { gap: 24, paddingBottom: 40 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.accent, fontSize: 22, fontWeight: '700' },
  name: { color: colors.strong, fontSize: 17, fontWeight: '700' },
  pro: { color: colors.accent, fontWeight: '700', letterSpacing: 1 },
  signedOut: { gap: 14, padding: 16, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  note: { color: colors.text, backgroundColor: colors.line, borderRadius: 12, padding: 12, fontSize: 14 },
  groupTitle: { color: colors.mute, fontSize: 13, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase', paddingHorizontal: 4 },
  group: { borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  row: { minHeight: 56, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowLabel: { color: colors.text, fontSize: 16, fontWeight: '500' },
  rowValue: { color: colors.mute, fontSize: 13, marginTop: 2 },
  chevron: { color: colors.mute, fontSize: 22 },
  goPro: { color: colors.accent, fontWeight: '700' },
  chips: { flexDirection: 'row', gap: 8 },
  stack: { flexDirection: 'column', alignItems: 'stretch', gap: 10 },
})
