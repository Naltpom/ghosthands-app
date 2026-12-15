import { router } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useT } from '../../lib/usePrefs'
import { Icon } from '../../ui/Icon'
import { VoteButton } from '../../ui/VoteButton'
import { colors } from '../../ui/theme'
import type { Post } from '../types'

/** Une publication dans une liste : titre, auteur, morceau d'origine, like. */
export function PostRow({ post, onChange }: { post: Post; onChange: (patch: Partial<Post>) => void }) {
  const { t } = useT()
  const sub = [
    post.author ? t('social.by', { handle: post.author.handle }) : t('community.by', { name: post.credit_name }),
    post.piece ? t('social.cover', { title: post.piece.title }) : `${post.bpm} BPM`,
    post.comments ? t('social.commentsN', { n: post.comments }) : null,
  ].filter(Boolean).join(' · ')
  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" onPress={() => router.push(`/community/${post.id}`)} style={styles.main}>
        <View style={styles.titleLine}>
          {!post.playable && <Icon name="lock" size={14} color={colors.mute} />}
          <Text style={styles.title} numberOfLines={1}>{post.title}</Text>
        </View>
        <Text style={styles.sub} numberOfLines={1}>{sub}</Text>
        {post.elected
          ? <Text style={styles.picked}>{t('social.elected', { day: post.elected.day })}</Text>
          : post.status === 'selected' && <Text style={styles.picked}>{t('community.selected')}</Text>}
      </Pressable>
      <VoteButton groove={post} onChange={onChange} />
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  main: { flex: 1, minWidth: 0, gap: 2, minHeight: 44, justifyContent: 'center' },
  titleLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { color: colors.strong, fontSize: 15, fontWeight: '600', flexShrink: 1 },
  sub: { color: colors.mute, fontSize: 13 },
  picked: { color: colors.free, fontSize: 12, fontWeight: '700', marginTop: 2 },
})
