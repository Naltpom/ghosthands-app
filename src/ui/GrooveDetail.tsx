import { router } from 'expo-router'
import { useState, type ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ApiError } from '../lib/api'
import type { Draft } from '../lib/compose'
import { remix } from '../lib/compositions'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { BackButton } from './BackButton'
import { Button } from './Button'
import { GroovePreview } from './GroovePreview'
import { Icon } from './Icon'
import { colors } from './theme'

interface Props {
  groove: Draft
  kicker: string
  by?: string
  practice: () => void
  /** Ouvre le jeu sur ce morceau ; sans elle, pas de bouton manette. */
  game?: () => void
  from: { token: string } | { submission_id: number }
  /** Haut de fiche (image et écoute), au-dessus du titre. */
  cover?: ReactNode
  children?: ReactNode
  action?: ReactNode
}

/** Morceau d'un autre (lien partagé ou communauté) : aperçu, entraînement, remix dans « Mes morceaux ». */
export function GrooveDetail({ groove, kicker, by, practice, game, from, cover, children, action }: Props) {
  const { t } = useT()
  const { entitlement } = useSession()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const bars = groove.bars > 1 ? t('compose.barsN', { n: groove.bars }) : t('compose.bars1')

  const makeRemix = async () => {
    if (!entitlement.pro) { router.push('/pro?why=remix'); return }
    setBusy(true)
    setMessage(null)
    try {
      const c = await remix(from)
      router.replace(`/compose/${c.id}`)
    } catch (e) {
      setMessage(t(e instanceof ApiError && e.status === 409 ? 'compose.tooMany' : 'common.error'))
      setBusy(false)
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <BackButton />
        {action}
      </View>
      <ScrollView contentContainerStyle={{ gap: 20, paddingBottom: 16 }}>
        {cover}
        <View style={{ gap: 6 }}>
          <Text style={styles.kicker}>{kicker}</Text>
          <Text style={styles.h1} accessibilityRole="header">{groove.title}</Text>
          <Text style={styles.sub}>{[by, t('compose.summary', { bpm: groove.bpm, beats: groove.beats_per_bar, bars })].filter(Boolean).join(' · ')}</Text>
        </View>
        <GroovePreview g={groove} />
        {children}
        {message && <Text style={styles.error} accessibilityRole="alert">{message}</Text>}
      </ScrollView>
      <View style={{ gap: 10 }}>
        <View style={styles.actions}>
          {game && (
            <Pressable accessibilityRole="button" accessibilityLabel={t('game.open')} onPress={game}
              style={({ pressed }) => [styles.game, pressed && { opacity: 0.75 }]}>
              <Icon name="gamepad" size={26} color={colors.text} />
            </Pressable>
          )}
          <Button label={t('compose.practice')} style={{ flex: 1 }} onPress={practice} />
        </View>
        <Button label={entitlement.pro ? t('share.remix') : t('share.remixPro')} kind="ghost" disabled={busy}
          icon={<Icon name="copy" size={18} color={colors.text} />} onPress={() => void makeRemix()} />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: 10 },
  game: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 16 },
  kicker: { color: colors.accent, fontWeight: '700', fontSize: 13, letterSpacing: 1, textTransform: 'uppercase' },
  h1: { color: colors.strong, fontSize: 30, fontWeight: '700' },
  sub: { color: colors.mute, fontSize: 15 },
  error: { color: '#FCA5A5', fontSize: 14 },
})
