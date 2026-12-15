import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { fetchNotes } from '../../lib/catalog'
import { baseBpm, buildHits, countByLimb, formatTime, LIMB_COLORS, LIMBS, sectionsOf, type SheetNotes } from '../../lib/practice'
import { useSession } from '../../lib/session'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { colors } from '../../ui/theme'
import { countByPart, INSTRUMENTS, isInstrument, isPitched, PITCHED } from '../../instruments'
import type { Key } from '../../lib/i18n'
import { useT } from '../../lib/usePrefs'
import { Versions } from '../../social/ui/Versions'

export default function Song() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { entitlement } = useSession()
  const { t } = useT()
  const [data, setData] = useState<SheetNotes | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    fetchNotes(Number(id), entitlement.pro).then(setData, () => setError(true))
  }, [id, entitlement.pro])

  const key = data && isInstrument(data.instrument) ? data.instrument : 'batterie'
  const parts = useMemo(() => {
    if (!data) return []
    if (!isPitched(key)) {
      const counts = countByLimb(buildHits(data.notes))
      return LIMBS.map(l => ({ id: l, label: `limb.${l}` as Key, color: LIMB_COLORS[l], count: counts[l] }))
    }
    const model = PITCHED[key]
    const counts = countByPart(model.notes(data.notes), model.parts)
    return model.parts.map(p => ({ ...p, count: counts[p.id] }))
  }, [data, key])
  const sections = useMemo(() => (data ? sectionsOf(data) : []), [data])
  const total = data ? data.full_duration ?? data.duration : 0

  return (
    <SafeAreaView style={styles.screen}>
      <BackButton />
      {error && <Text style={styles.sub}>{t('common.songError')}</Text>}
      {!data && !error && <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />}
      {data && (
        <>
          <ScrollView contentContainerStyle={{ gap: 22, paddingBottom: 16 }}>
            <View style={{ gap: 6 }}>
              <Text style={styles.kicker}>{t(INSTRUMENTS[key].label).toUpperCase()}</Text>
              <Text style={styles.h1} accessibilityRole="header">{data.title}</Text>
              <Text style={styles.sub}>
                {[data.composer, `${Math.round(baseBpm(data))} BPM`, data.time_signature, formatTime(total)].filter(Boolean).join(' · ')}
              </Text>
            </View>
            <View style={styles.limbs}>
              {parts.map(p => (
                <View key={p.id} style={styles.limb}>
                  <View style={[styles.dot, { backgroundColor: p.color }]} />
                  <Text style={styles.limbLabel}>{t(p.label)}</Text>
                  <Text style={styles.limbCount}>{p.count}</Text>
                </View>
              ))}
            </View>
            {!data.full && (
              <Pressable accessibilityRole="button" onPress={() => router.push('/pro')} style={styles.preview}>
                <Text style={styles.previewText}>{t('song.preview', { s: Math.round(data.duration) })}</Text>
              </Pressable>
            )}
            <View style={{ gap: 8 }}>
              <Text style={styles.h2}>{t('song.sections')}</Text>
              {sections.map((s, i) => (
                <Pressable key={`${s.start}-${i}`} accessibilityRole="button" style={styles.section}
                  onPress={() => router.push({ pathname: '/play/[id]', params: { id, section: String(i) } })}>
                  <Text style={styles.sectionName}>{s.name}</Text>
                  <Text style={styles.sub}>{formatTime(s.start)}</Text>
                </Pressable>
              ))}
            </View>
            {!!data.piece_slug && <Versions piece={data.piece_slug} />}
          </ScrollView>
          <Button label={t('song.practice')} onPress={() => router.push({ pathname: '/play/[id]', params: { id } })} />
        </>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 20 },
  kicker: { color: colors.accent, fontWeight: '700', fontSize: 13 },
  h1: { color: colors.strong, fontSize: 30, fontWeight: '700' },
  h2: { color: colors.mute, fontSize: 15, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 15 },
  limbs: { flexDirection: 'row', gap: 8 },
  limb: { flex: 1, backgroundColor: colors.card, borderRadius: 12, paddingVertical: 12, alignItems: 'center', gap: 6 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  limbLabel: { color: '#CBD5E1', fontSize: 12 },
  limbCount: { color: colors.text, fontSize: 14, fontWeight: '600' },
  preview: { borderRadius: 12, borderWidth: 1, borderColor: colors.accent, padding: 14 },
  previewText: { color: colors.accent, fontSize: 14 },
  section: { minHeight: 48, borderRadius: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionName: { color: colors.text, fontSize: 15, fontWeight: '500' },
})
