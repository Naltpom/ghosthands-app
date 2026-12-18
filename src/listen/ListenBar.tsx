import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { formatTime } from '../lib/practice'
import { useT } from '../lib/usePrefs'
import { colors } from '../ui/theme'
import { seekAt } from './logic'
import { seek, useListen } from './store'

/** Avancement de l'écoute sur la fiche : la barre se touche ou se glisse pour aller où l'on veut. */
export function ListenBar({ k, total }: { k: string; total: number }) {
  const { t } = useT()
  const s = useListen(k)
  const [width, setWidth] = useState(0)
  const [drag, setDrag] = useState<number | null>(null)
  const end = s.end || total
  const at = drag ?? s.position
  const ratio = end > 0 ? Math.min(1, at / end) : 0
  const pick = (x: number) => setDrag(seekAt(x, width, end))
  return (
    <View style={styles.wrap}>
      <View accessible accessibilityRole="adjustable" accessibilityLabel={t('listen.seek')}
        accessibilityValue={{ min: 0, max: Math.round(end), now: Math.round(at), text: `${formatTime(at)} / ${formatTime(end)}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={e => seek(k, s.position + (e.nativeEvent.actionName === 'increment' ? 10 : -10))}
        onLayout={e => setWidth(e.nativeEvent.layout.width)} style={styles.hit}
        onStartShouldSetResponder={() => s.key !== null} onMoveShouldSetResponder={() => s.key !== null}
        onResponderGrant={e => pick(e.nativeEvent.locationX)} onResponderMove={e => pick(e.nativeEvent.locationX)}
        onResponderRelease={() => { if (drag !== null) seek(k, drag); setDrag(null) }}
        onResponderTerminate={() => setDrag(null)}>
        <View style={styles.track} pointerEvents="none">
          <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
        </View>
        <View pointerEvents="none" style={[styles.thumb, { left: Math.max(0, ratio * width - 7) }]} />
      </View>
      <View style={styles.times}>
        <Text style={styles.time}>{formatTime(at)}</Text>
        <Text style={styles.time}>{formatTime(end)}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: 2 },
  hit: { height: 28, justifyContent: 'center' },
  track: { height: 4, borderRadius: 2, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: 4, backgroundColor: colors.accent },
  thumb: { position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: colors.strong },
  time: { color: colors.mute, fontSize: 12, fontVariant: ['tabular-nums'] },
  times: { flexDirection: 'row', justifyContent: 'space-between' },
})
