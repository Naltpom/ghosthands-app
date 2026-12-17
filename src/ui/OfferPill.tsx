import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { LOCALES, type Lang, type Translate } from '../lib/i18n'
import { isLive, leftOf, type Offer } from '../lib/offer'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { colors } from './theme'

/** Heure courante, mise à jour chaque minute : l'échéance n'affiche jamais de secondes. */
export function useMinute(): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(id)
  }, [])
  return now
}

export function endText(endsAt: string, now: number, t: Translate, lang: Lang, short = false): string | null {
  const left = leftOf(endsAt, now)
  if (!left) return null
  if ('hours' in left) return t('offer.hours', { n: left.hours })
  if ('minutes' in left) return t('offer.minutes', { n: left.minutes })
  const date = left.until.toLocaleString(LOCALES[lang], { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  return t(short ? 'offer.untilShort' : 'offer.until', { date })
}

/** Petit bandeau de l'accueil tant que l'offre personnelle court et que son bandeau n'a pas été fermé. */
export function OfferPill() {
  const { offer, dismissOffer } = useSession()
  const { t, lang } = useT()
  const now = useMinute()
  if (!isLive(offer, now) || offer.dismissed) return null
  const label = `${t('offer.pill', { tier: t(`tier.${offer.tier}`) })} · ${endText(offer.ends_at, now, t, lang, true)}`
  return <Pill offer={offer} label={label} onClose={() => void dismissOffer()} closeLabel={t('offer.close')} />
}

function Pill({ offer, label, onClose, closeLabel }: { offer: Offer; label: string; onClose: () => void; closeLabel: string }) {
  return (
    <View style={styles.pill}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => router.push('/pro')} style={styles.body} key={offer.kind}>
        <Text style={styles.text} numberOfLines={1}>{label}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} hitSlop={10} style={styles.close}>
        <Text style={styles.closeText}>×</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', maxWidth: '100%', minHeight: 36, borderRadius: 18,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.pro, paddingLeft: 14 },
  body: { flexShrink: 1, paddingVertical: 8 },
  text: { color: colors.pro, fontSize: 13, fontWeight: '600' },
  close: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: colors.mute, fontSize: 18, lineHeight: 20 },
})
