import { useImage } from '@shopify/react-native-skia'
import { router } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { StyleSheet, Text, useWindowDimensions, View, type ViewProps } from 'react-native'
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { call } from '../lib/api'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { memberVars, platformVars } from '../members/model'
import { BOOM, ease, FILM, layout, spotAt, STILL } from '../members/show'
import { CELL, cover, Stage } from '../members/Stage'
import { useDigits } from '../members/useDigits'
import { useFilm } from '../members/useFilm'
import { Button } from '../ui/Button'
import { colors, fonts } from '../ui/theme'

const POSTER = require('../../assets/joined/poster.webp')
const TITLE = 32

function Rise({ t, at, style, ...props }: ViewProps & { t: SharedValue<number>; at: number }) {
  const rise = useAnimatedStyle(() => ({ opacity: ease(t.value, at, 0.5), transform: [{ translateY: 18 * (1 - ease(t.value, at, 0.5)) }] }))
  return <Animated.View style={[style, rise]} {...props} />
}

/** Numéro d'inscrit du compte, ouvert une fois par `useMemberWelcome`. */
export default function Joined() {
  const { t, lang } = useT()
  const live = useSession().member
  const [member] = useState(live)
  const { width, height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const { image, time, still } = useFilm()
  const poster = useImage(still ? POSTER : null)
  const text = member ? memberVars(member, lang).n : ''
  const number = useMemo(() => layout(text), [text])
  const sheets = useDigits(number.glyphs)
  useEffect(() => {
    if (!member) return router.back()
    void call('/api/music/app/member/seen', { method: 'POST' }).catch(() => {})
  }, [member])
  if (!member) return null

  const middle = spotAt(STILL, 0).y * FILM.height * cover(width, height).scale
  const half = Math.min(middle - insets.top - TITLE - 12, width * 0.88 / number.width * CELL.height / CELL.width / 2)
  const vars = memberVars(member, lang)
  const platform = member.platform && t('member.platform', platformVars(member.platform, lang))
  return (
    <View style={styles.screen}>
      <Stage width={width} height={height} image={image} poster={poster} time={time} glyphs={number.glyphs} sheets={sheets}
        size={2 * half * CELL.width / CELL.height} />
      <View style={StyleSheet.absoluteFill} accessible accessibilityRole="header" pointerEvents="none"
        accessibilityLabel={`${t('member.title')} ${vars.n} ${t('member.total', vars)}. ${platform ?? ''}`}>
        <Rise t={time} at={BOOM + 0.25} style={[styles.text, { top: middle - half - TITLE }]}><Text style={styles.line}>{t('member.title')}</Text></Rise>
        <Rise t={time} at={BOOM + 0.5} style={[styles.text, { top: middle + half }]}><Text style={styles.line}>{t('member.total', vars)}</Text></Rise>
        {platform && <Rise t={time} at={BOOM + 0.7} style={[styles.text, { top: middle + half + TITLE }]}><Text style={styles.platform}>{platform}</Text></Rise>}
      </View>
      <Rise t={time} at={BOOM + 1.2} style={[styles.button, { bottom: insets.bottom + 20 }]}>
        <Button label={t('member.go')} onPress={() => router.back()} />
      </Rise>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.highway, overflow: 'hidden' },
  text: { position: 'absolute', left: 20, right: 20 },
  line: { color: colors.strong, fontSize: 24, lineHeight: TITLE, fontFamily: fonts.title, textAlign: 'center' },
  platform: { color: colors.text, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  button: { position: 'absolute', alignSelf: 'center', width: '90%', maxWidth: 480 },
})
