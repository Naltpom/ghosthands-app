import * as Application from 'expo-application'
import { useEffect, useState } from 'react'
import { Linking, Modal, Platform, StyleSheet, Text, View } from 'react-native'
import { call } from '../lib/api'
import { launchChecked } from '../lib/launch'
import { useT } from '../lib/usePrefs'
import { Button } from '../ui/Button'
import { colors, fonts } from '../ui/theme'
import { ALPHA_LINKS, isOutdated, storeLinks, type Releases, type Store } from './store'

const STORE: Store = Platform.OS === 'ios' ? 'ios' : 'android'

async function openStore(): Promise<void> {
  const [app, web] = storeLinks(STORE)
  await Linking.openURL(app).catch(() => Linking.openURL(web))
}

const open = (url: string) => { void Linking.openURL(url).catch(() => {}) }

/** À chaque ouverture de l'app : un build plus récent est sur le store, on propose d'y aller. Android, pendant la
 * bêta : le build ne vient que du test fermé, d'où les étapes pour y passer (fermable, pour ne bloquer personne). */
export function StoreUpdate() {
  const { t } = useT()
  const [show, setShow] = useState(false)

  useEffect(() => {
    call<Releases>('/api/music/app/release')
      .then(r => isOutdated(Application.nativeBuildVersion, STORE, r), () => false)
      .then(outdated => { setShow(outdated); launchChecked('store', outdated) })
  }, [])

  return (
    <Modal visible={show} transparent animationType="fade" onRequestClose={() => setShow(false)}>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          {STORE === 'android' ? (
            <>
              <Text style={styles.title} accessibilityRole="header">{t('storeUpdate.alphaTitle')}</Text>
              <Text style={styles.body}>{t('storeUpdate.alphaBody')}</Text>
              <Button label={t('storeUpdate.alphaGroup')} onPress={() => open(ALPHA_LINKS.group)} />
              <Button label={t('storeUpdate.alphaOld')} onPress={() => open(ALPHA_LINKS.old)} />
              <Button label={t('storeUpdate.alphaTest')} onPress={() => open(ALPHA_LINKS.test)} />
              <Button label={t('storeUpdate.alphaUpdate')} onPress={() => void openStore()} />
            </>
          ) : (
            <>
              <Text style={styles.title} accessibilityRole="header">{t('storeUpdate.title')}</Text>
              <Text style={styles.body}>{t('storeUpdate.bodyIos')}</Text>
              <Button label={t('storeUpdate.update')} onPress={() => { setShow(false); void openStore() }} />
            </>
          )}
          <Button label={t('storeUpdate.later')} kind="ghost" onPress={() => setShow(false)} />
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 },
  card: { backgroundColor: colors.card, borderRadius: 20, padding: 22, gap: 12, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.strong, fontSize: 22, fontFamily: fonts.title },
  body: { color: colors.mute, fontSize: 15, lineHeight: 22, marginBottom: 6 },
})
