import { Text, View } from 'react-native'
import { useT } from '../lib/usePrefs'
import { colors } from '../ui/theme'
import { APP_NAMES, PLATFORM_NAMES, seen, type Activity, type Seen } from './activity'
import { adminStyles, useDay } from './ui'

export function useSeenLabel() {
  const { t } = useT()
  const day = useDay()
  return (s: Seen) => {
    switch (s.kind) {
      case 'online': return t('admin.online')
      case 'minutes': return t('admin.minutesAgo', { n: s.n })
      case 'hours': return t('admin.hoursAgo', { n: s.n })
      case 'days': return t('admin.daysAgo', { n: s.n })
      case 'date': return day(s.iso)
    }
  }
}

/** Une ligne par app et plateforme, la plus récente d'abord ; « en ligne » en couleur. */
export function ActivityLines({ activity }: { activity: Activity[] }) {
  const { t } = useT()
  const label = useSeenLabel()
  const now = Date.now()
  if (!activity.length) return <Text style={adminStyles.meta}>{t('admin.noActivity')}</Text>
  return (
    <View style={{ gap: 2 }}>
      {activity.map(a => {
        const s = seen(a.last_seen_at, now)
        return (
          <Text key={`${a.app}-${a.platform}`} style={adminStyles.meta}>
            {APP_NAMES[a.app] ?? a.app} · {PLATFORM_NAMES[a.platform] ?? a.platform} ·{' '}
            <Text style={s.kind === 'online' ? { color: colors.free, fontWeight: '700' } : undefined}>{label(s)}</Text>
          </Text>
        )
      })}
    </View>
  )
}
