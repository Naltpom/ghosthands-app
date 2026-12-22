import { BoardLink, openGame } from '../../game/Promote'
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { FavoriteButton } from '../../favorites/FavoriteButton'
import { SongFeedback } from '../../feedback/ui'
import { useT } from '../../lib/usePrefs'
import { getPost } from '../../social/api'
import { useLive } from '../../social/live'
import { livePost } from '../../social/liveModel'
import type { Post } from '../../social/types'
import { Comments } from '../../social/ui/Comments'
import { openMoreMenu } from '../../social/ui/more'
import { PostStats } from '../../social/ui/PostStats'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { GrooveDetail } from '../../ui/GrooveDetail'
import { Icon } from '../../ui/Icon'
import { VoteButton } from '../../ui/VoteButton'
import { colors } from '../../ui/theme'
import { Cover } from '../../listen/Cover'
import { DifficultyBars } from '../../listen/Difficulty'
import { postFull, postNotes } from '../../listen/sources'
import { useStopOnBlur } from '../../listen/store'
import { VideoLinks } from '../../listen/VideoLinks'

const PLATFORMS: Record<string, string> = { youtube: 'YouTube', instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', other: 'Web' }
const APP_ICONS = new Set(['instagram', 'youtube', 'tiktok'])

export default function CommunitySong() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t } = useT()
  const [loaded, setPost] = useState<Post | null>(null)
  const live = useLive()
  const post = loaded && livePost(loaded, live)
  const [gone, setGone] = useState(false)
  useStopOnBlur()

  const load = useCallback(() => getPost(Number(id)).then(setPost, () => setGone(true)), [id])
  useFocusEffect(useCallback(() => { void load() }, [load]))

  if (!post) return (
    <SafeAreaView style={styles.screen}>
      <BackButton />
      {gone ? <Text style={styles.sub}>{t('common.songError')}</Text> : <ActivityIndicator color={colors.accent} />}
    </SafeAreaView>
  )
  const author = post.author
  return (
    <GrooveDetail groove={{ ...post, notes: post.notes ?? [] }} kicker={t(post.status === 'selected' ? 'community.selected' : 'community.kicker')}
      by={author ? undefined : t('community.by', { name: post.credit_name })} from={{ submission_id: post.id }}
      cover={<Cover k={`post:${post.id}`} id={post.id} title={post.title} image={post.image} total={postNotes(post).duration}
        make={() => postFull(post)} />}
      action={<FavoriteButton kind="post" id={post.id} />}
      practice={() => (post.playable ? router.push({ pathname: '/play/[id]', params: { id, source: 'community' } }) : router.push('/pro?why=song'))}
      game={() => (post.playable ? openGame({ kind: 'post', id: post.id }) : router.push('/pro?why=song'))}>
      <View style={styles.row}>
        {author && (
          <Pressable accessibilityRole="link" onPress={() => router.push(`/u/${author.handle}`)} style={{ flex: 1 }}>
            <Text style={styles.author}>@{author.handle}</Text>
            <Text style={styles.sub}>{author.display_name}</Text>
          </Pressable>
        )}
        {!post.mine && (
          <Pressable accessibilityRole="button" accessibilityLabel={t('social.more')} hitSlop={10}
            onPress={() => openMoreMenu({ kind: 'post', id: post.id, handle: author?.handle, image: !!post.image }, () => router.back())}>
            <Icon name="more" size={22} color={colors.mute} />
          </Pressable>
        )}
      </View>
      {(!!post.level || !!post.elected?.videos.length) && (
        <View style={styles.row}>
          <View style={{ flex: 1 }}><DifficultyBars level={post.level} label /></View>
          <VideoLinks videos={post.elected?.videos} />
        </View>
      )}
      {post.elected && (
        <View style={styles.elected}>
          <Text style={styles.electedText}>{t('social.elected', { day: post.elected.day })}</Text>
          {post.elected.videos.filter(v => !APP_ICONS.has(v.platform)).map(v => (
            <Pressable key={v.url} accessibilityRole="link" onPress={() => Linking.openURL(v.url)}>
              <Text style={styles.link}>{t('social.watch', { platform: PLATFORMS[v.platform] ?? v.platform })}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <Pressable accessibilityRole={post.mine ? 'button' : 'text'} disabled={!post.mine}
        onPress={() => router.push({ pathname: '/community/piece', params: { id: String(post.id) } })}>
        <Text style={styles.sub}>
          {t('social.original')} : {post.piece ? post.piece.title : t('social.originalNone')}{post.mine ? ' ›' : ''}
        </Text>
      </Pressable>
      {!post.playable && (
        <Pressable accessibilityRole="button" onPress={() => router.push('/pro?why=song')} style={styles.locked}>
          <Text style={styles.lockedTitle}>{t('social.locked')}</Text>
          <Text style={styles.lockedText}>{t('social.lockedText')}</Text>
        </Pressable>
      )}
      <View style={styles.row}>
        <VoteButton groove={post} large />
        <Button label={t('social.sendToFriend')} kind="chip" icon={<Icon name="send" size={16} color={colors.text} />}
          onPress={() => router.push({ pathname: '/send/[id]', params: { id: String(post.id) } })} />
      </View>
      {post.playable && <BoardLink song={{ kind: 'post', id: post.id }} title={post.title} />}
      {post.mine && <PostStats id={post.id} />}
      <Comments postId={post.id} />
      <SongFeedback song={`p${post.id}`} />
    </GrooveDetail>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  author: { color: colors.accent, fontSize: 16, fontWeight: '600' },
  sub: { color: colors.mute, fontSize: 14 },
  elected: { borderRadius: 12, borderWidth: 1, borderColor: colors.free, padding: 12, gap: 6 },
  electedText: { color: colors.free, fontWeight: '700' },
  link: { color: colors.accent, textDecorationLine: 'underline' },
  locked: { borderRadius: 12, borderWidth: 1, borderColor: colors.accent, padding: 14, gap: 4 },
  lockedTitle: { color: colors.accent, fontWeight: '700' },
  lockedText: { color: colors.text, fontSize: 14, lineHeight: 20 },
})
