import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { ratingSeen, sendRating } from '../../feedback/api'
import { QUESTIONS, type Scores } from '../../feedback/model'
import { StarPicker, TextArea } from '../../feedback/ui'
import { useT } from '../../lib/usePrefs'
import { Button } from '../../ui/Button'
import { SheetScroll } from '../../ui/SheetPanel'
import { SheetScreen } from '../../ui/SheetScreen'
import { colors, fonts } from '../../ui/theme'

/** Notes demandées une seule fois par compte, après une heure d'utilisation : l'affichage suffit à ne plus la montrer. */
export default function Rate() {
  const { t } = useT()
  const [scores, setScores] = useState<Scores>({})
  const [detail, setDetail] = useState('')
  const [sent, setSent] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => { ratingSeen().catch(() => {}) }, [])

  const send = async () => {
    setFailed(false)
    try { await sendRating(scores, detail); setSent(true) } catch { setFailed(true) }
  }
  if (sent) return (
    <SheetScreen style={styles.thanks}>
      <Text style={styles.h1} accessibilityRole="header" accessibilityLiveRegion="polite">{t('feedback.thanks')}</Text>
      <Text style={styles.sub}>{t('feedback.laterHint')}</Text>
      <Button label={t('common.close')} style={{ alignSelf: 'stretch' }} onPress={() => router.back()} />
    </SheetScreen>
  )
  return (
    <SheetScreen>
      <SheetScroll contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={{ gap: 8 }}>
          <Text style={styles.h1} accessibilityRole="header">{t('feedback.rateTitle')}</Text>
          <Text style={styles.sub}>{t('feedback.rateText')}</Text>
        </View>
        {QUESTIONS.map(q => (
          <StarPicker key={q} label={t(`feedback.q.${q}`)} value={scores[q]} onChange={n => setScores(s => ({ ...s, [q]: n }))} />
        ))}
        <TextArea label={t('feedback.detail')} value={detail} onChangeText={setDetail} />
        {failed && <Text style={styles.error} accessibilityRole="alert">{t('common.error')}</Text>}
        <Button label={t('feedback.send')} disabled={!Object.keys(scores).length} onPress={() => send()} />
        <Button kind="ghost" label={t('feedback.later')} onPress={() => router.back()} />
        <Text style={[styles.sub, { textAlign: 'center' }]}>{t('feedback.laterHint')}</Text>
      </SheetScroll>
    </SheetScreen>
  )
}

const styles = StyleSheet.create({
  content: { gap: 14, paddingBottom: 16 },
  thanks: { justifyContent: 'center', alignItems: 'center', gap: 16 },
  h1: { color: colors.strong, fontSize: 28, lineHeight: 32, fontFamily: fonts.title },
  sub: { color: colors.mute, fontSize: 15, lineHeight: 21 },
  error: { color: colors.danger, fontSize: 14 },
})
