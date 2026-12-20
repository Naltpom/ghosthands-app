import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { myProfile } from '../social/api'
import type { Profile } from '../social/types'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { FollowLinks } from '../ui/FollowLinks'
import { TopBar } from '../ui/TopBar'
import { RING_COLORS } from '../progress/rings'
import { useProgress } from '../progress/store'
import { colors, fonts } from '../ui/theme'

function Row({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.raised }]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Icon name="next" size={18} color={colors.mute} />
    </Pressable>
  )
}

/** Son compte, ouvert par l'avatar en haut à droite : profil, page publique, abonnement, réglages et pages Ghost Hands. */
export default function Me() {
  const { t } = useT()
  const { user, entitlement, admin, signIn } = useSession()
  const [profile, setProfile] = useState<Profile | null>(null)

  useFocusEffect(useCallback(() => {
    if (!user) { setProfile(null); return }
    myProfile().then(setProfile, () => {})
  }, [user]))

  const handle = profile?.handle
  const ring = useProgress()?.ring
  return (
    <SafeAreaView style={styles.screen} >
      <TopBar title={t('tabs.me')}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('settings.title')} hitSlop={8} onPress={() => router.push('/settings')}
          style={({ pressed }) => [styles.gear, pressed && { opacity: 0.75 }]}>
          <Icon name="gear" size={22} color={colors.text} />
        </Pressable>
      </TopBar>
      <ScrollView contentContainerStyle={{ gap: 20, paddingBottom: 24 }}>
        {user ? (
          <View style={styles.card}>
            <View style={[styles.avatar, !!ring && { borderWidth: 3, borderColor: RING_COLORS[ring] }]}><Text style={styles.avatarText}>{(handle ?? user.name ?? user.email ?? '?').slice(0, 1).toUpperCase()}</Text></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.name} numberOfLines={1}>{handle ? `@${handle}` : t('me.noHandle')}</Text>
              <Text style={styles.sub} numberOfLines={1}>{profile?.display_name ?? user.email ?? ''}</Text>
            </View>
            {!!entitlement.plan && <Text style={styles.pro}>{t(`tier.badge.${entitlement.plan}`)}</Text>}
          </View>
        ) : (
          <View style={[styles.card, { flexDirection: 'column', alignItems: 'stretch' }]}>
            <Text style={styles.sub}>{t('me.signedOut')}</Text>
            <Button label={t('common.signIn')} onPress={() => void signIn()} />
          </View>
        )}
        {!!user && !entitlement.pro && (
          <View style={{ gap: 12 }}>
            <View style={{ gap: 4 }}>
              <Text style={styles.h2} accessibilityRole="header">{t('me.offers')}</Text>
              <Text style={styles.sub}>{t('pro.sub')}</Text>
            </View>
            <Button label={t('me.seePlans')} onPress={() => router.push('/pro')} />
          </View>
        )}
        <View style={styles.group}>
          {user && <Row label={t('profile.edit')} onPress={() => router.push('/profile')} />}
          {!!handle && <Row label={t('me.page')} onPress={() => router.push(`/u/${handle}`)} />}
          {(entitlement.pro || entitlement.plan === 'player') && <Row label={t(entitlement.pro ? 'pro.titlePro' : 'pro.titlePlayer')} onPress={() => router.push('/pro')} />}
          {user && <Row label={t('progress.title')} onPress={() => router.push('/progress')} />}
          {user && <Row label={t('home.saved')} onPress={() => router.push('/saved')} />}
          {user && <Row label={t('referral.title')} onPress={() => router.push('/invite')} />}
          {user && <Row label={t('push.title')} onPress={() => router.push('/settings/notifications')} />}
          {admin && <Row label={t('admin.mode')} onPress={() => router.push('/(admin)/reports')} />}
        </View>
        <FollowLinks />
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 12, gap: 16 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 20, backgroundColor: colors.card },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.text, fontSize: 24, fontFamily: fonts.title },
  name: { color: colors.strong, fontSize: 18, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 14, lineHeight: 20 },
  pro: { color: colors.pro, fontWeight: '700', letterSpacing: 1 },
  group: { borderRadius: 16, backgroundColor: colors.card, overflow: 'hidden' },
  row: { minHeight: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.line },
  rowLabel: { color: colors.text, fontSize: 16 },
  gear: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  h2: { color: colors.strong, fontSize: 20, fontFamily: fonts.title },
})
