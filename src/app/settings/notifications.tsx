import * as Notifications from 'expo-notifications'
import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { AppState, Linking, ScrollView, StyleSheet, Switch, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useT } from '../../lib/usePrefs'
import { getKinds, KINDS, setKind, type Kind, type Kinds } from '../../push/api'
import { Button } from '../../ui/Button'
import { colors } from '../../ui/theme'
import { TopBar } from '../../ui/TopBar'

/** Types de notifications reçus par le compte, et rappel quand le téléphone les a coupées. */
export default function NotificationSettings() {
  const { t } = useT()
  const [kinds, setKinds] = useState<Kinds | null>(null)
  const [blocked, setBlocked] = useState(false)
  const [error, setError] = useState(false)

  useFocusEffect(useCallback(() => {
    const readPermission = () => { Notifications.getPermissionsAsync().then(p => setBlocked(p.status !== 'granted'), () => {}) }
    getKinds().then(setKinds, () => setError(true))
    readPermission()
    const sub = AppState.addEventListener('change', s => { if (s === 'active') readPermission() })
    return () => sub.remove()
  }, []))

  // Une bascule ne touche que son type : deux réponses croisées ne s'écrasent pas.
  const toggle = (kind: Kind, on: boolean) => {
    const only = (value: boolean) => setKinds(k => k && { ...k, [kind]: value })
    only(on)
    setKind(kind, on).then(out => only(out[kind]), () => only(!on))
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title={t('push.title')} />
      <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 40 }}>
        <Text style={styles.hint}>{t('push.intro')}</Text>
        {blocked && (
          <View style={styles.card}>
            <Text style={styles.label}>{t('push.off')}</Text>
            <Button label={t('push.openSettings')} kind="chip" onPress={() => Linking.openSettings()} />
          </View>
        )}
        {error && <Text style={styles.hint}>{t('common.error')}</Text>}
        {kinds && (
          <View style={styles.group}>
            {KINDS.map((kind, i) => (
              <View key={kind} style={[styles.row, i < KINDS.length - 1 && styles.rowLine]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.label}>{t(`push.${kind}`)}</Text>
                  <Text style={styles.hint}>{t(`push.${kind}Hint`)}</Text>
                </View>
                <Switch value={kinds[kind]} onValueChange={on => toggle(kind, on)} accessibilityLabel={t(`push.${kind}`)}
                  trackColor={{ true: colors.accent, false: colors.border }} thumbColor={colors.strong} />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20, paddingTop: 12, gap: 16 },
  card: { gap: 12, padding: 16, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  group: { borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  row: { minHeight: 64, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  label: { color: colors.text, fontSize: 16, fontWeight: '500' },
  hint: { color: colors.mute, fontSize: 13, lineHeight: 18 },
})
