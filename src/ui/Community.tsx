import { useCallback, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { hallOfFame, listPosts } from '../social/api'
import { PostFeed } from '../social/ui/PostFeed'
import { useT } from '../lib/usePrefs'
import { Button } from './Button'
import { DifficultyFilter } from '../listen/Difficulty'
import type { DifficultySort } from '../listen/logic'
import { useStopOnBlur } from '../listen/store'
import { colors } from './theme'

type Tab = 'top' | 'new' | 'hall'

/** Morceaux publiés par les membres : on écoute, on like ; le plus aimé de la semaine devient chaque jour une vidéo. */
export function Community() {
  const { t } = useT()
  const [tab, setTab] = useState<Tab>('top')
  const [level, setLevel] = useState<number | null>(null)
  const [sort, setSort] = useState<DifficultySort>('none')
  useStopOnBlur()
  const load = useCallback((offset: number) => (tab === 'hall' ? hallOfFame(offset)
    : listPosts({ sort: sort === 'none' ? tab : sort, level }, offset)), [tab, sort, level])

  return (
    <PostFeed load={load} empty={t(tab === 'hall' ? 'social.hallEmpty' : 'community.empty')} error={t('community.error')}
      header={
        <View style={{ gap: 12, marginBottom: 4 }}>
          <Text style={styles.intro}>{t('community.intro')}</Text>
          <View style={styles.sorts}>
            {([['top', 'community.top'], ['new', 'community.new'], ['hall', 'social.hall']] as const).map(([id, label]) => (
              <Button key={id} label={t(label)} kind={tab === id ? 'chipOn' : 'chip'} onPress={() => setTab(id)} />
            ))}
          </View>
          {tab !== 'hall' && <DifficultyFilter level={level} sort={sort} onLevel={setLevel} onSort={setSort} />}
        </View>
      } />
  )
}

const styles = StyleSheet.create({
  intro: { color: colors.mute, fontSize: 14, lineHeight: 20 },
  sorts: { flexDirection: 'row', gap: 8 },
})
