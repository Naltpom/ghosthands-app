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

/** Une ligne de compte : avatar, nom, une ligne d'infos, une étiquette à droite ; ouvre la fiche. */
export function MemberRow({ id, name, meta, online, tag, first, card, onPress }: {
  id: number; name: string; meta: string; online?: boolean; tag?: TagSpec; first?: boolean; card?: boolean
  onPress: () => void
}) {
  const { t } = useT()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${name}, ${meta}`} accessibilityHint={t('admin.member')} onPress={onPress}
      style={({ pressed }) => [styles.row, card ? styles.card : !first && styles.sep, pressed && { backgroundColor: colors.raised }]}>
      <Avatar id={id} name={name} online={online} />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>{name}</Text>
        <Text style={styles.meta} numberOfLines={1}>{meta}</Text>
      </View>
      {tag && <Tag tag={tag} />}
      <View style={styles.chevron}><Icon name="chevron" size={16} color={colors.mute} /></View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center' },
  initial: { color: colors.bg, fontWeight: '700' },
  dot: { position: 'absolute', right: -1, bottom: -1, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: colors.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, paddingHorizontal: 14 },
  sep: { borderTopWidth: 1, borderTopColor: colors.line },
  card: { borderRadius: 14, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  body: { flex: 1, minWidth: 0, gap: 2 },
  name: { color: colors.strong, fontSize: 15, fontWeight: '700' },
  meta: { color: colors.mute, fontSize: 12 },
  chevron: { transform: [{ rotate: '90deg' }] },
})
