import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useT } from '../lib/usePrefs'
import { Icon } from '../ui/Icon'
import { colors } from '../ui/theme'
import { avatarColor } from './insights'
import { adminStyles } from './ui'

export function Avatar({ id, name, size = 38, online }: { id: number; name: string; size?: number; online?: boolean }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: avatarColor(id) }]}>
      <Text style={[styles.initial, { fontSize: size * 0.42 }]}>{(name.replace('@', '')[0] ?? '?').toUpperCase()}</Text>
      {online !== undefined && <View style={[styles.dot, { backgroundColor: online ? colors.free : colors.border }]} />}
    </View>
  )
}

export interface TagSpec { label: string; bg: string; fg: string }

export function Tag({ tag }: { tag: TagSpec }) {
  return <Text style={[adminStyles.tag, { backgroundColor: tag.bg, color: tag.fg }]}>{tag.label}</Text>
}

/** Une ligne de compte : avatar, nom et étiquette, puis une ligne d'infos ou une pastille ; ouvre la fiche. */
export function MemberRow({ id, name, meta, badge, online, tag, first, card, onPress }: {
  id: number; name: string; meta?: string; badge?: TagSpec; online?: boolean; tag?: TagSpec; first?: boolean; card?: boolean
  onPress: () => void
}) {
  const { t } = useT()
  const label = [name, tag?.label, badge?.label ?? meta].filter(Boolean).join(', ')
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={t('admin.member')} onPress={onPress}
      style={({ pressed }) => [styles.row, card ? styles.card : !first && styles.sep, pressed && { backgroundColor: colors.raised }]}>
      <Avatar id={id} name={name} online={online} />
      <View style={styles.body}>
        <View style={styles.line}>
          <Text style={styles.name} numberOfLines={1}>{name}</Text>
          {tag && <Tag tag={tag} />}
        </View>
        {badge ? <Text style={[styles.badge, { backgroundColor: badge.bg, color: badge.fg }]}>{badge.label}</Text>
          : meta ? <Text style={styles.meta} numberOfLines={1}>{meta}</Text> : null}
      </View>
      <View style={styles.chevron}><Icon name="chevron" size={16} color={colors.mute} /></View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center' },
  initial: { color: colors.bg, fontWeight: '700' },
  dot: { position: 'absolute', right: -1, bottom: -1, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: colors.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, paddingHorizontal: 14, paddingVertical: 10 },
  sep: { borderTopWidth: 1, borderTopColor: colors.line },
  card: { borderRadius: 14, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  body: { flex: 1, minWidth: 0, gap: 5 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flexShrink: 1, color: colors.strong, fontSize: 15, fontWeight: '700' },
  badge: { alignSelf: 'flex-start', fontSize: 12, fontWeight: '700', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  meta: { color: colors.mute, fontSize: 12 },
  chevron: { transform: [{ rotate: '90deg' }] },
})
