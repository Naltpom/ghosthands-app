import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ApiError } from '../lib/api'
import { useT } from '../lib/usePrefs'
import { buyFreeze, chooseRing, type Ring } from '../progress/api'
import { Insights } from '../progress/Insights'
import { ProgressCard } from '../progress/ProgressCard'
import { RING_COLORS } from '../progress/rings'
import { patchProgress, useProgress } from '../progress/store'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { TopBar } from '../ui/TopBar'
import { colors, fonts } from '../ui/theme'

/** Progression complète et récompenses : solde de notes, gels de série, anneau d'avatar. */
export default function ProgressScreen() {
  const { t } = useT()
  const p = useProgress()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async (job: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await job()
    } catch (e) {
      setError(e instanceof ApiError && e.message === 'freezes_full' ? t('rewards.full')
        : e instanceof ApiError && e.message === 'not_enough_points' ? t('rewards.notEnough') : t('common.error'))
    } finally {
      setBusy(false)
    }
  }
  const freeze = () => run(async () => patchProgress(await buyFreeze()))
  const ring = (r: Ring | null) => run(async () => patchProgress(await chooseRing(r)))

  return (
    <SafeAreaView style={styles.screen}>
      <TopBar title={t('progress.title')} />
      <ScrollView contentContainerStyle={{ gap: 20, paddingBottom: 24 }}>
        <ProgressCard />
        {p && <Insights p={p} />}
        {p && (
          <View style={{ gap: 12 }}>
            <View style={styles.head}>
              <Text style={styles.h2} accessibilityRole="header">{t('rewards.title')}</Text>
              <Text style={styles.balance}>{t('home.points', { n: p.points })}</Text>
            </View>
            <Text style={styles.sub}>{t('rewards.how')}</Text>
            {!!error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
            <View style={styles.card}>
              <Icon name="snow" size={26} color={colors.frozen} />
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{t('rewards.freeze')}</Text>
                <Text style={styles.sub}>{t('rewards.freezeHint', { max: p.max_freezes })}</Text>
                <Text style={styles.sub}>{t('rewards.freezeOwned', { n: p.freezes, max: p.max_freezes })}</Text>
              </View>
              <Button label={t('home.points', { n: p.costs.freeze })} kind="chip" disabled={busy || p.freezes >= p.max_freezes}
                onPress={() => void freeze()} />
            </View>
            <View style={[styles.card, { flexDirection: 'column', alignItems: 'stretch' }]}>
              <Text style={styles.title}>{t('rewards.rings')}</Text>
              <Text style={styles.sub}>{t('rewards.ringsHint')}</Text>
              <View style={styles.rings} accessibilityRole="radiogroup">
                <RingChoice label={t('rewards.ringNone')} on={!p.ring} onPress={() => void ring(null)} />
                {p.all_rings.map(r => (
                  <RingChoice key={r} color={RING_COLORS[r]} on={p.ring === r} onPress={() => void ring(r)}
                    label={p.rings.includes(r) ? t(`rewards.ring.${r}`) : `${t(`rewards.ring.${r}`)} · ${t('home.points', { n: p.costs.ring })}`} />
                ))}
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

function RingChoice({ label, color, on, onPress }: { label: string; color?: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [styles.ring, on && styles.ringOn, pressed && { opacity: 0.8 }]}>
      <View style={[styles.swatch, { borderColor: color ?? colors.border }]} />
      <Text style={styles.ringText} numberOfLines={1}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 12, gap: 16 },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  h2: { color: colors.strong, fontSize: 20, fontFamily: fonts.title },
  balance: { color: colors.pro, fontSize: 16, fontWeight: '700' },
  sub: { color: colors.mute, fontSize: 14, lineHeight: 20 },
  error: { color: colors.danger, fontSize: 14 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18, backgroundColor: colors.card },
  title: { color: colors.text, fontSize: 16, fontWeight: '600' },
  rings: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  ring: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: 22,
    borderWidth: 1, borderColor: colors.border },
  ringOn: { backgroundColor: colors.raised, borderColor: colors.text },
  swatch: { width: 20, height: 20, borderRadius: 10, borderWidth: 3 },
  ringText: { color: colors.text, fontSize: 14 },
})
