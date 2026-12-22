import { router } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import { Tap } from '../../ui/Tap'
import { useSession } from '../../lib/session'
import { useT } from '../../lib/usePrefs'
import { Icon } from '../../ui/Icon'
import { colors } from '../../ui/theme'
import { handleSocialError } from '../act'
import { addSheetComment, listSheetComments } from '../../feed/api'
import { addComment, deleteComment, listComments } from '../api'
import { commented, useLive } from '../live'
import { postKey } from '../liveModel'
import type { Comment } from '../types'
import { openMoreMenu } from './more'
import { notify } from '../../ui/dialog'

interface Props { postId?: number; sheetId?: number; title?: boolean; onCount?: () => void }

/** Commentaires publics d'une publication ou d'un morceau du catalogue, du plus récent ; signaler, bloquer, supprimer le
 * sien. */
export function Comments({ postId, sheetId, title = true, onCount }: Props) {
  const { t } = useT()
  const { user, signIn } = useSession()
  const { blocked } = useLive()
  const key = sheetId !== undefined ? `s${sheetId}` : postKey(postId ?? 0)
  const [items, setItems] = useState<Comment[]>([])
  const [next, setNext] = useState<number | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async (before?: number) => {
    const d = await (sheetId !== undefined ? listSheetComments(sheetId, before) : listComments(postId ?? 0, before)).catch(() => null)
    if (!d) return
    setItems(prev => (before ? [...prev, ...d.items] : d.items))
    setNext(d.next_before)
  }, [postId, sheetId])

  useEffect(() => { void load() }, [load])

  const shown = items.filter(c => c.mine || !blocked.has(c.author.handle))
  const send = async () => {
    if (!user && !(await signIn())) return
    const body = text.trim()
    if (!body) return
    setBusy(true)
    try {
      const c = await (sheetId !== undefined ? addSheetComment(sheetId, body) : addComment(postId ?? 0, body))
      setItems(prev => [c, ...prev])
      setText('')
      commented(key, 1)
      onCount?.()
    } catch (e) {
      if (!handleSocialError(e)) void notify(t('common.error'))
    } finally { setBusy(false) }
  }

  const remove = (c: Comment) => deleteComment(c.id).then(() => { setItems(prev => prev.filter(x => x.id !== c.id)); commented(key, -1) })

  return (
    <View style={{ gap: 10 }}>
      {title && <Text style={styles.h2}>{t('social.comments')}</Text>}
      <View style={styles.compose}>
        <TextInput value={text} onChangeText={setText} placeholder={t('social.commentHint')} placeholderTextColor={colors.mute}
          style={styles.input} maxLength={500} multiline accessibilityLabel={t('social.commentHint')} />
        <Tap accessibilityRole="button" accessibilityLabel={t('social.commentSend')} disabled={busy || !text.trim()}
          onPress={() => send()} style={[styles.send, (busy || !text.trim()) && { opacity: 0.4 }]} hitSlop={6}>
          <Icon name="send" size={18} color={colors.bg} />
        </Tap>
      </View>
      {shown.length === 0 && <Text style={styles.mute}>{t('social.noComments')}</Text>}
      {shown.map(c => (
        <View key={c.id} style={styles.comment}>
          <View style={{ flex: 1, gap: 2 }}>
            <Tap accessibilityRole="link" onPress={() => router.push(`/u/${c.author.handle}`)}>
              <Text style={styles.author}>@{c.author.handle}</Text>
            </Tap>
            <Text style={styles.body}>{c.body}</Text>
          </View>
          <Tap accessibilityRole="button" accessibilityLabel={c.mine ? t('social.delete') : t('social.more')} hitSlop={10}
            onPress={() => openMoreMenu({ kind: 'comment', id: c.id, handle: c.author.handle, mine: c.mine },
              undefined, c.can_delete ? () => remove(c) : undefined)}>
            <Icon name={c.mine ? 'trash' : 'more'} size={18} color={colors.mute} />
          </Tap>
        </View>
      ))}
      {next !== null && (
        <Tap accessibilityRole="button" onPress={() => load(next)} style={{ paddingVertical: 8 }}>
          <Text style={styles.more}>{t('social.more')}</Text>
        </Tap>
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
