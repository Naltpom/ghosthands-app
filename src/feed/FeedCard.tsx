import { router } from 'expo-router'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Tap } from '../ui/Tap'
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming, ZoomIn } from 'react-native-reanimated'
import { FavoriteButton } from '../favorites/FavoriteButton'
import { decorFor, rideDecor } from '../game/slide/decors'
import type { Clock } from '../instruments/common/useSongNow'
import { useSongNow } from '../instruments/common/useSongNow'
import type { Key } from '../lib/i18n'
import { useT } from '../lib/usePrefs'
import { DifficultyBars } from '../listen/Difficulty'
import { Icon, type IconName } from '../ui/Icon'
import { SongBackdrop } from '../ui/SongBackdrop'
import { colors, fonts } from '../ui/theme'
import { FeedStage } from './FeedStage'
import { compactCount } from './logic'
import type { FeedCard as Card } from './types'

export interface CardActions {
  like: (card: Card, on: boolean) => void
  likers: (card: Card) => void
  comments: (card: Card) => void
  share: (card: Card) => void
  more: (card: Card) => void
  learn: (card: Card) => void
  battle: (card: Card) => void
  loop: (card: Card) => void
}

interface Props { card: Card; active: boolean; focused: boolean; width: number; height: number; topInset: number; actions: CardActions }

const CAPTION_MS = 5000
/** La légende se lit aussi sur un décor clair, sans voile qui couvrirait la vue parcours. */
const SHADOW = { textShadowColor: 'rgba(0, 0, 0, 0.7)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 }
const CAPTION_DIM = 0.2
const DOUBLE_TAP_MS = 260

function RailButton({ icon, label, count, on, onPress, onCount }: { icon: IconName; label: string; count?: number; on?: boolean
  onPress: () => void; onCount?: () => void }) {
  return (
    <View style={styles.railItem}>
      <Tap accessibilityRole="button" accessibilityLabel={label} accessibilityState={on === undefined ? undefined : { selected: on }}
        hitSlop={6} onPress={onPress} style={({ pressed }) => [styles.railButton, pressed && styles.pressed]}>
        <Icon name={icon} size={26} color={on ? colors.danger : colors.strong} />
      </Tap>
      {count !== undefined && (
        <Tap accessibilityRole="button" disabled={!onCount} onPress={onCount} hitSlop={6}>
          <Text style={styles.count}>{compactCount(count)}</Text>
        </Tap>
      )}
    </View>
  )
}

function Progress({ clock, from, to }: { clock: Clock; from: number; to: number }) {
  const now = useSongNow(clock)
  const span = Math.max(0.1, to - from)
  const fill = useAnimatedStyle(() => ({ width: `${Math.max(0, Math.min(1, (now.value - from) / span)) * 100}%` }))
  return <View style={styles.track}><Animated.View style={[styles.fill, fill]} /></View>
}

/** Une carte plein écran : les mains en fond, l'interface par-dessus. Tap = pause, double tap = j'aime, appui long =
 * l'interface s'efface pour regarder les mains. */
function FeedCardView({ card, active, focused, width, height, topInset, actions }: Props) {
  const { t } = useT()
  const [paused, setPaused] = useState(false)
  const [clean, setClean] = useState(false)
  const [time, setTime] = useState<{ clock: Clock; from: number; to: number }>({ clock: { wallMs: 0, song: 0, rate: 0 }, from: 0, to: 1 })
  const lastTap = useRef(0)
  const single = useRef<ReturnType<typeof setTimeout> | null>(null)
  const burst = useSharedValue(0)
  const chrome = useSharedValue(1)
  const caption = useSharedValue(1)

  useEffect(() => { if (!active) setPaused(false) }, [active])
  useEffect(() => () => { if (single.current) clearTimeout(single.current) }, [])
  useEffect(() => { chrome.value = withTiming(clean ? 0 : 1, { duration: 180 }) }, [clean, chrome])
  useEffect(() => {
    caption.value = active && !paused ? withDelay(CAPTION_MS, withTiming(CAPTION_DIM, { duration: 400 })) : withTiming(1, { duration: 180 })
  }, [active, paused, caption])

  const onPress = () => {
    const now = Date.now()
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      if (single.current) clearTimeout(single.current)
      single.current = null
      lastTap.current = 0
      burst.value = withSequence(withTiming(1, { duration: 120 }), withTiming(0, { duration: 520 }))
      if (!card.liked) actions.like(card, true)
      return
    }
    lastTap.current = now
    single.current = setTimeout(() => { single.current = null; setPaused(p => !p) }, DOUBLE_TAP_MS)
  }

  const heart = useAnimatedStyle(() => ({ opacity: burst.value, transform: [{ scale: 0.6 + burst.value * 0.6 }] }))
  const overlay = useAnimatedStyle(() => ({ opacity: chrome.value }))
  const dimmed = useAnimatedStyle(() => ({ opacity: chrome.value * caption.value }))
  const stageH = Math.round(height * 0.62)
  const stageTop = topInset + 56
  const decor = useMemo(() => ((card.backdrop ?? 'ride') === 'ride' ? rideDecor(card.decor) ?? decorFor(card.id) : null),
    [card.backdrop, card.decor, card.id])
  const frame = decor ? { top: 0, height } : { top: stageTop, height: stageH }
  const author = card.author
  const meta = [card.instrument_label ?? t(`instrument.${card.instrument}` as Key), card.style ? t(`style.${card.style}` as Key) : null,
    card.bpm ? t('feed.bpm', { n: card.bpm }) : null].filter(Boolean).join(' · ')

  return (
    <View style={{ width, height, backgroundColor: colors.bg }}>
      {!decor && <SongBackdrop seed={card.id} background={card.background} image={card.image} sharp={clean} />}
      <Tap style={StyleSheet.absoluteFill} onPress={onPress} delayLongPress={280} onLongPress={() => setClean(true)}
        onPressOut={() => setClean(false)} accessibilityRole="button" accessibilityLabel={t(paused ? 'play.play' : 'play.pause')}
        accessibilityHint={t('feed.holdHint')}>
        <View style={[styles.stage, frame]} pointerEvents="none">
          <FeedStage card={card} active={active && focused} paused={paused} width={width} height={frame.height} decor={decor}
            onClock={(clock, from, to) => setTime({ clock, from, to })} onLoop={() => actions.loop(card)} />
        </View>
        {paused && (
          <Animated.View entering={ZoomIn.duration(140)} style={styles.pausedIcon} pointerEvents="none">
            <Icon name="play" size={44} color={colors.strong} />
          </Animated.View>
        )}
        <Animated.View style={[styles.burst, heart]} pointerEvents="none">
          <Icon name="heartFill" size={110} color={colors.danger} />
        </Animated.View>
      </Tap>

      {!decor && <Animated.View style={[styles.shade, { top: stageTop + stageH }, overlay]} pointerEvents="none" />}
      <Animated.View style={[styles.bottom, overlay]} pointerEvents={clean ? 'none' : 'box-none'}>
        <View style={styles.top} pointerEvents="box-none">
          <Animated.View style={[styles.caption, dimmed]} pointerEvents="box-none">
            <Tap accessibilityRole="link" disabled={!author || author.official} hitSlop={4}
              onPress={() => author && router.push(`/u/${author.handle}`)}>
              <Text style={styles.handle}>@{author?.handle ?? 'ghosthands'}{author?.official ? '  ✓' : ''}</Text>
            </Tap>
            <Text style={styles.title} numberOfLines={2}>{card.title}</Text>
            {card.composer && <Text style={styles.sub} numberOfLines={1}>{t('feed.original', { name: card.composer })}</Text>}
            <View style={styles.metaRow}>
              <DifficultyBars level={card.level} />
              <Text style={styles.sub} numberOfLines={1}>{meta}</Text>
            </View>
            {card.likes_today !== undefined && <Text style={styles.today}>{t('feed.todayLikes', { n: card.likes_today })}</Text>}
          </Animated.View>
          <View style={styles.rail} pointerEvents="box-none">
            <RailButton icon={card.liked ? 'heartFill' : 'heart'} on={card.liked} label={t(card.liked ? 'feed.unlike' : 'feed.like')}
              count={card.likes} onPress={() => actions.like(card, !card.liked)} onCount={() => actions.likers(card)} />
            <RailButton icon="chat" label={t('feed.comments')} count={card.comments} onPress={() => actions.comments(card)}
              onCount={() => actions.comments(card)} />
            <View style={styles.railItem}><FavoriteButton kind={card.kind} id={card.id} /></View>
            <RailButton icon="share" label={t('feed.share')} onPress={() => actions.share(card)} />
            <RailButton icon="more" label={t('feed.more')} onPress={() => actions.more(card)} />
          </View>
        </View>
        <View style={styles.ctas} pointerEvents="box-none">
          <Tap accessibilityRole="button" accessibilityLabel={t('feed.learn')} onPress={() => actions.learn(card)}
            style={({ pressed }) => [styles.cta, pressed && styles.pressed]}>
            <Icon name="note" size={20} color={colors.bg} />
            <Text style={styles.ctaText}>{t('feed.learn')}</Text>
          </Tap>
          {card.kind === 'sheet' && (
            <Tap accessibilityRole="button" accessibilityLabel={t('feed.battle')} onPress={() => actions.battle(card)}
              style={({ pressed }) => [styles.cta, styles.battle, pressed && styles.pressed]}>
              <Icon name="gamepad" size={20} color={colors.bg} />
              <Text style={styles.ctaText}>{t('feed.battle')}</Text>
            </Tap>
          )}
        </View>
      </Animated.View>
      <Animated.View style={[styles.progress, overlay]} pointerEvents="none">
        <Progress clock={time.clock} from={time.from} to={time.to} />
      </Animated.View>
    </View>
  )
}

export const FeedCard = memo(FeedCardView)

const styles = StyleSheet.create({
  stage: { position: 'absolute', left: 0, right: 0, opacity: 0.96 },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(13, 18, 32, 0.72)' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 14, gap: 14 },
  top: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  caption: { flex: 1, paddingLeft: 16, gap: 4 },
  handle: { color: colors.strong, fontSize: 15, fontWeight: '700', ...SHADOW },
  title: { color: colors.strong, fontSize: 22, lineHeight: 27, fontFamily: fonts.title, ...SHADOW },
  sub: { color: colors.mute, fontSize: 13, flexShrink: 1, ...SHADOW },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  today: { color: colors.pro, fontSize: 13, fontWeight: '600' },
  rail: { paddingRight: 2, alignItems: 'center', gap: 12 },
  ctas: { flexDirection: 'row', gap: 10, paddingHorizontal: 16 },
  railItem: { alignItems: 'center', gap: 2 },
  railButton: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(22, 29, 48, 0.72)' },
  count: { color: colors.strong, fontSize: 12, fontWeight: '600' },
  cta: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: 22, backgroundColor: colors.accent },
  battle: { backgroundColor: colors.pro },
  ctaText: { color: colors.bg, fontSize: 13, fontWeight: '700' },
  pausedIcon: { position: 'absolute', alignSelf: 'center', top: '45%', width: 84, height: 84, borderRadius: 42,
    backgroundColor: 'rgba(13, 18, 32, 0.6)', alignItems: 'center', justifyContent: 'center' },
  burst: { position: 'absolute', alignSelf: 'center', top: '38%' },
  progress: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  track: { height: 3, backgroundColor: 'rgba(238, 241, 248, 0.18)' },
  fill: { height: 3, backgroundColor: colors.accent },
  pressed: { opacity: 0.75 },
})
