import { useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { APP_NAMES, appActivity, displayName, isOnline, PLATFORM_NAMES } from '../../../admin/activity'
import { getMember, getMemberInsights, getMemberModeration, type Member, type MemberModeration } from '../../../admin/api'
import { byDay, duration, level, type Did, type MemberInsights, type TimelineItem } from '../../../admin/insights'
import { ActivityLines } from '../../../admin/ActivityLines'
import { MemberActions, usePlanLabel } from '../../../admin/MemberActions'
import { Avatar, Tag, type TagSpec } from '../../../admin/MemberRow'
import { AdminScreen, adminStyles, Section, useDay } from '../../../admin/ui'
import { useScreenLabel } from '../../../admin/useScreenLabel'
import { formatScore } from '../../../game/board'
import { LEVELS, type Level } from '../../../game/model'
import { useT } from '../../../lib/usePrefs'
import { localDay as phoneDay } from '../../../progress/meter'
import { BackButton } from '../../../ui/BackButton'
import { colors, fonts } from '../../../ui/theme'

const DID: Did[] = ['opened', 'onboarding', 'played', 'game', 'offers', 'shared']
const HEAT = [colors.line, '#1E4A63', '#2B7FA6', colors.accent]

const isLevel = (s: string): s is Level => (LEVELS as readonly string[]).includes(s)
const pad = (n: number) => String(n).padStart(2, '0')
const localDay = (iso: string) => phoneDay(new Date(iso))
const clock = (iso: string) => { const d = new Date(iso); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }

function useLine() {
  const { t } = useT()
  const screen = useScreenLabel()
  return (e: TimelineItem) => {
    const level = 'detail' in e && e.detail && isLevel(e.detail) ? e.detail : null
    const song = 'title' in e ? e.title || t('admin.privateSong') : ''
    const mode = level ? t(`game.level.${level}`) : ''
    switch (e.kind) {
      case 'play_start': return t('admin.ev.play_start', { title: song })
      case 'play_end': return t('admin.ev.play_end', { title: song, t: duration(e.value ?? 0), tempo: e.detail ?? '100' })
      case 'game_start': return t('admin.ev.game_start', { title: song, level: mode })
      case 'game_end': return t('admin.ev.game_end', { title: song, level: mode, score: level ? formatScore(level, e.value ?? 0) : e.value ?? 0 })
      case 'share': return e.song ? t('admin.ev.shareOf', { title: song, level: mode }) : t('admin.ev.share')
      case 'challenge_sent': return e.song ? t('admin.ev.challengeOf', { title: song, level: mode }) : t('admin.ev.challenge_sent')
      case 'offer_view': return e.detail ? t('admin.ev.offersFrom', { why: e.detail }) : t('admin.ev.offer_view')
      case 'screens': return t('admin.ev.screens', { list: e.screens.map(s => `${screen(s.name)} ×${s.count}`).join(', ') })
      case 'practice': return t('admin.ev.practice', { title: e.title, t: duration(e.seconds) })
      case 'score': return t('admin.ev.score', { title: e.title ?? t('admin.aPost'), level: t(`game.level.${e.level}`), stars: e.stars })
      case 'favorite': return e.title ? t('admin.ev.favorite', { title: e.title }) : t('admin.ev.favoritePost')
      case 'post': return t('admin.ev.post', { title: e.title || t('admin.aPost') })
      case 'feed': return t('admin.ev.feed', { views: e.views, likes: e.likes })
      case 'app_open': return t('admin.ev.app_open', { app: `${PLATFORM_NAMES[e.platform] ?? e.platform} ${e.version}` })
      default: return t(`admin.ev.${e.kind}`)
    }
  }
}

function Header({ m, info }: { m: Member; info: MemberInsights }) {
  const { t } = useT()
  const day = useDay()
  const planLabel = usePlanLabel()
  const online = isOnline(appActivity(m.activity), Date.now())
  const tags = [
    online && { label: t('admin.online.tag'), bg: colors.free, fg: colors.bg },
    info.beta && { label: `${t('admin.beta')} ${PLATFORM_NAMES[info.beta.platform]}`, bg: colors.raised, fg: colors.text },
    m.gift && { label: planLabel(m.gift.plan), bg: colors.pro, fg: colors.bg },
    info.app && { label: t('admin.appVersion', { v: info.app.version }), bg: colors.raised, fg: colors.text },
    m.status === 'blocked' && { label: t('admin.blocked'), bg: colors.danger, fg: colors.bg },
  ].filter(Boolean) as TagSpec[]
  const facts = [
    m.signup_app ? t('admin.joinedVia', { day: day(m.created_at), app: APP_NAMES[m.signup_app] ?? m.signup_app })
      : t('admin.joined', { day: day(m.created_at) }),
    info.beta && t('admin.betaSince', { day: day(info.beta.created_at) }),
    info.first_open_at && t('admin.firstOpen', { day: day(info.first_open_at) }),
  ].filter(Boolean).join(' · ')
  return (
    <View style={{ gap: 12 }}>
      <View style={styles.who}>
        <Avatar id={m.id} name={displayName(m)} size={60} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.name} numberOfLines={1}>{m.name || m.email}</Text>
          <Text style={adminStyles.meta} numberOfLines={1}>{m.handle ? `@${m.handle} · ` : ''}{m.email}</Text>
        </View>
      </View>
      <View style={styles.tags}>
        {tags.map(x => <Tag key={x.label} tag={x} />)}
      </View>
      <Text style={adminStyles.meta}>{facts}</Text>
      <ActivityLines activity={m.activity} />
    </View>
  )
}

export default function MemberSheet() {
  const { t } = useT()
  const day = useDay()
  const line = useLine()
  const planLabel = usePlanLabel()
  const id = Number(useLocalSearchParams<{ id: string }>().id)
  const [m, setM] = useState<Member | null>(null)
  const [info, setInfo] = useState<MemberInsights | null>(null)
  const [mod, setMod] = useState<MemberModeration | null>(null)
  const [error, setError] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const load = useCallback(async () => {
    try {
      const [a, b, c] = await Promise.all([getMember(id), getMemberInsights(id), getMemberModeration(id).catch(() => null)])
      setM(a); setInfo(b); setMod(c); setError(false)
    } catch { setError(true) }
  }, [id])
  useEffect(() => { void load() }, [load])
  const refresh = async () => { setRefreshing(true); await load(); setRefreshing(false) }

  const today = phoneDay()
  const yesterday = phoneDay(new Date(Date.now() - 86_400_000))
  const dayLabel = (d: string) => (d === today ? t('admin.today') : d === yesterday ? t('admin.yesterday') : day(`${d}T12:00:00`))
  return (
    <AdminScreen title={t('admin.member')} left={<BackButton />}>
      <ScrollView contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.mute} />}>
        {error && <Text style={styles.error} accessibilityLiveRegion="polite">{t('common.error')}</Text>}
        {!m || !info ? (error ? null : <ActivityIndicator color={colors.mute} />) : (
          <>
            <Header m={m} info={info} />
            <View style={styles.kpis}>
              {([[info.totals.active_days, 'admin.activeDays'], [duration(info.totals.practice_seconds), 'admin.practice'],
                [info.totals.games, 'admin.games'], [info.totals.songs, 'admin.songs']] as const).map(([v, k]) => (
                <View key={k} style={styles.kpi} accessible accessibilityLabel={`${v} ${t(k)}`}>
                  <Text style={styles.kpiValue}>{v}</Text>
                  <Text style={styles.kpiLabel}>{t(k)}</Text>
                </View>
              ))}
            </View>
            <Section title={t('admin.last30')} hint={t('admin.last30Hint')}>
              <View style={styles.cal}>
                {info.calendar.map(c => (
                  <View key={c.day} style={[styles.cell, { backgroundColor: HEAT[level(c.seconds, c.active)] }]}
                    accessible accessibilityLabel={`${day(`${c.day}T12:00:00`)} ${duration(c.seconds)}`} />
                ))}
              </View>
            </Section>
            <Section title={t('admin.funnel')}>
              <View style={styles.steps}>
                {DID.map(s => (
                  <View key={s} style={styles.step} accessible accessibilityLabel={`${t(`admin.did.${s}`)} ${info.steps[s] ? '✓' : '✗'}`}>
                    <View style={[styles.mark, { backgroundColor: info.steps[s] ? colors.free : colors.border }]}>
                      {info.steps[s] && <Text style={styles.markText}>✓</Text>}
                    </View>
                    <Text style={[styles.text, !info.steps[s] && { color: colors.mute }]}>{t(`admin.did.${s}`)}</Text>
                  </View>
                ))}
              </View>
            </Section>
            <Section title={t('admin.songs')}>
              {info.songs.length ? info.songs.map(s => {
                const stars = Math.max(0, ...s.scores.map(x => x.stars))
                const best = s.scores.map(x => `${t(`game.level.${x.level}`)} ${x.score}`).join(' · ')
                return (
                  <View key={s.id} style={{ gap: 2 }}>
                    <View style={styles.between}>
                      <Text style={[styles.text, styles.strong, { flex: 1 }]} numberOfLines={1}>{s.title}</Text>
                      {stars > 0 && <Text style={{ color: colors.streak }}>{'★'.repeat(stars)}</Text>}
                    </View>
                    <Text style={adminStyles.meta}>
                      {[t('admin.songMeta', { t: duration(s.seconds), tempo: s.best_tempo }), s.mastered && t('admin.mastered'), best]
                        .filter(Boolean).join(' · ')}
                    </Text>
                  </View>
                )
              }) : <Text style={adminStyles.meta}>{t('admin.nothing')}</Text>}
            </Section>
            <View style={{ gap: 10 }}>
              <Text style={styles.h2} accessibilityRole="header">{t('admin.recent')}</Text>
              {info.timeline.length ? byDay(info.timeline, localDay).map(g => (
                <View key={g.day} style={{ gap: 6 }}>
                  <Text style={styles.dayLabel}>{dayLabel(g.day)}</Text>
                  <View style={styles.feed}>
                    {g.items.map((e, i) => (
                      <View key={`${e.kind}-${e.at}-${i}`} style={styles.event}>
                        <Text style={[adminStyles.meta, styles.clock]}>{clock(e.at)}</Text>
                        <Text style={[styles.text, { flex: 1 }]}>{line(e)}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )) : <Text style={adminStyles.meta}>{t('admin.nothing')}</Text>}
            </View>
            <Section title={t('admin.social')}>
              <Text style={adminStyles.meta}>{t('admin.socialLine', { posts: info.totals.posts, comments: info.totals.comments,
                favorites: info.totals.favorites, reports: mod?.counts.reports_open ?? 0 })}</Text>
              {mod?.entitlement?.plan && <Text style={adminStyles.meta}>{t('admin.plan', { plan: planLabel(mod.entitlement.plan) })}{mod.entitlement.source ? ` (${mod.entitlement.source})` : ''}</Text>}
            </Section>
            <MemberActions m={m} update={setM} />
          </>
        )}
      </ScrollView>
    </AdminScreen>
  )
}

const styles = StyleSheet.create({
  list: { gap: 16, paddingBottom: 40 },
  error: { color: colors.danger, fontSize: 14 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { color: colors.strong, fontSize: 24, fontFamily: fonts.title },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  kpis: { flexDirection: 'row', gap: 8 },
  kpi: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 14, backgroundColor: colors.card,
    borderWidth: 1, borderColor: colors.line },
  kpiValue: { color: colors.strong, fontSize: 20, fontFamily: fonts.title },
  kpiLabel: { color: colors.mute, fontSize: 11, textAlign: 'center' },
  cal: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  cell: { width: '8.4%', aspectRatio: 1, borderRadius: 5 },
  steps: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 },
  step: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: 8 },
  mark: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  markText: { color: colors.bg, fontSize: 11, fontWeight: '700' },
  between: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { color: colors.text, fontSize: 14 },
  strong: { color: colors.strong, fontWeight: '700' },
  h2: { color: colors.strong, fontSize: 16, fontWeight: '700' },
  dayLabel: { color: colors.mute, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  feed: { paddingHorizontal: 14, paddingVertical: 4, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  event: { flexDirection: 'row', gap: 12, paddingVertical: 9 },
  clock: { width: 40, paddingTop: 1 },
})
