import { Text } from 'react-native'
import { useT } from '../../lib/usePrefs'
import { duration, type Overview } from '../insights'
import { adminStyles, Section } from '../ui'
import { useScreenLabel } from '../useScreenLabel'
import { ShareRow, ValueRow } from './rows'

export function Usage({ data }: { data: Overview }) {
  const { t } = useT()
  const screen = useScreenLabel()
  const period = t('admin.daysShort', { n: data.days })
  return (
    <>
      <Section title={t('admin.funnel')} hint={t('admin.funnelHint')}>
        {data.funnel.map(f => <ShareRow key={f.step} label={t(`admin.step.${f.step}`)} users={f.users} total={data.size} />)}
      </Section>
      <Section title={t('admin.features')} hint={t('admin.featuresHint', { n: data.days })}>
        {data.features.map(f => <ShareRow key={f.name} label={t(`admin.feature.${f.name}`)} users={f.users} total={data.active} />)}
      </Section>
      <Section title={t('admin.topSongs')} hint={period}>
        {data.songs.length
          ? data.songs.map(s => <ValueRow key={s.id} label={s.title} value={t('admin.songUsers', { n: s.users, t: duration(s.seconds) })} />)
          : <Text style={adminStyles.meta}>{t('admin.noSongs')}</Text>}
      </Section>
      {data.screens.length > 0 && (
        <Section title={t('admin.topScreens')} hint={period}>
          {data.screens.map(s => <ValueRow key={s.name} label={screen(s.name)} value={t('admin.screenUsers', { n: s.users, v: s.views })} />)}
        </Section>
      )}
    </>
  )
}
