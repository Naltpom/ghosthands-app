import { router } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSession } from '../../lib/session'
import { useT } from '../../lib/usePrefs'
import { Icon } from '../../ui/Icon'
import { colors } from '../../ui/theme'
import { handleSocialError } from '../act'
import { addComment, deleteComment, listComments } from '../api'
import type { Comment } from '../types'
import { openMoreMenu } from './more'

/** Commentaires publics d'une publication, du plus récent ; signaler, bloquer, supprimer le sien. */
export function Comments({ postId, onCount }: { postId: number; onCount?: (delta: number) => void }) {
  const { t } = useT()
  const { user, signIn } = useSession()
  const [items, setItems] = useState<Comment[]>([])
  const [next, setNext] = useState<number | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async (before?: number) => {
    const d = await listComments(postId, before).catch(() => null)
    if (!d) return
    setItems(prev => (before ? [...prev, ...d.items] : d.items))
    setNext(d.next_before)
  }, [postId])

  useEffect(() => { void load() }, [load])

  const send = async () => {
    if (!user && !(await signIn())) return
    const body = text.trim()
    if (!body) return
    setBusy(true)
    try {
      const c = await addComment(postId, body)
      setItems(prev => [c, ...prev])
      setText('')
      onCount?.(1)
    } catch (e) {
      if (!handleSocialError(e)) Alert.alert(t('common.error'))
    } finally { setBusy(false) }
  }

  const remove = (c: Comment) => Alert.alert(t('social.delete'), undefined, [
    { text: t('social.cancel'), style: 'cancel' },
    { text: t('social.delete'), style: 'destructive', onPress: () => {
      deleteComment(c.id).then(() => { setItems(prev => prev.filter(x => x.id !== c.id)); onCount?.(-1) }, () => Alert.alert(t('common.error')))
    } },
  ])

  return (
    <View style={{ gap: 10 }}>
      <Text style={styles.h2}>{t('social.comments')}</Text>
      <View style={styles.compose}>
        <TextInput value={text} onChangeText={setText} placeholder={t('social.commentHint')} placeholderTextColor={colors.mute}
          style={styles.input} maxLength={500} multiline accessibilityLabel={t('social.commentHint')} />
        <Pressable accessibilityRole="button" accessibilityLabel={t('social.commentSend')} disabled={busy || !text.trim()}
          onPress={() => void send()} style={[styles.send, (busy || !text.trim()) && { opacity: 0.4 }]} hitSlop={6}>
          <Icon name="send" size={18} color={colors.bg} />
        </Pressable>
      </View>
      {items.length === 0 && <Text style={styles.mute}>{t('social.noComments')}</Text>}
      {items.map(c => (
        <View key={c.id} style={styles.comment}>
          <View style={{ flex: 1, gap: 2 }}>
            <Pressable accessibilityRole="link" onPress={() => router.push(`/u/${c.author.handle}`)}>
              <Text style={styles.author}>@{c.author.handle}</Text>
            </Pressable>
            <Text style={styles.body}>{c.body}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={c.mine ? t('social.delete') : t('social.more')} hitSlop={10}
            onPress={() => (c.mine ? remove(c) : openMoreMenu(t, { kind: 'comment', id: c.id, handle: c.author.handle },
              () => setItems(prev => prev.filter(x => x.author.handle !== c.author.handle)), c.can_delete ? () => remove(c) : undefined))}>
            <Icon name={c.mine ? 'trash' : 'more'} size={18} color={colors.mute} />
          </Pressable>
        </View>
      ))}
      {next !== null && (
        <Pressable accessibilityRole="button" onPress={() => void load(next)} style={{ paddingVertical: 8 }}>
          <Text style={styles.more}>{t('social.more')}</Text>
        </Pressable>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  h2: { color: colors.mute, fontSize: 15, fontWeight: '600' },
  compose: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card,
    color: colors.text, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  mute: { color: colors.mute, fontSize: 14 },
  comment: { flexDirection: 'row', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
  author: { color: colors.accent, fontSize: 13, fontWeight: '600' },
  body: { color: colors.text, fontSize: 15, lineHeight: 21 },
  more: { color: colors.mute, textDecorationLine: 'underline', textAlign: 'center' },
})
