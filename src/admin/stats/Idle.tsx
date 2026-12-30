import { router } from 'expo-router'
import { StyleSheet, Text, View } from 'react-native'
import { useT } from '../../lib/usePrefs'
import { colors } from '../../ui/theme'
import { displayName, PLATFORM_NAMES, seen } from '../activity'
import { useSeenLabel } from '../ActivityLines'
import type { Overview } from '../insights'
import { MemberRow } from '../MemberRow'
import { adminStyles } from '../ui'

export function Idle({ people }: { people: Overview['idle'] }) {
  const { t } = useT()
  const label = useSeenLabel()
  const now = Date.now()
  if (!people.length) return <Text style={adminStyles.meta}>{t('admin.empty')}</Text>
  return (
    <>
      <Text style={adminStyles.meta}>{t('admin.idleHint')}</Text>
      <View style={styles.rows}>
        {people.map((p, i) => {
          const meta = [p.platform && PLATFORM_NAMES[p.platform], t('admin.lastStep', { step: t(`admin.step.${p.stage}`) })].filter(Boolean).join(' · ')
          return <MemberRow key={p.id} id={p.id} name={displayName(p)} meta={meta} first={i === 0}
            tag={{ label: p.last_seen_at ? label(seen(p.last_seen_at, now)) : t('admin.never'), bg: colors.raised, fg: colors.danger }}
            onPress={() => router.push(`/(admin)/member/${p.id}`)} />
        })}
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  rows: { borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
})
