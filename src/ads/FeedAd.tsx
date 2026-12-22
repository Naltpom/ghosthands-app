import { useEffect } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useT } from '../lib/usePrefs'
import { track } from '../telemetry'
import { colors, fonts } from '../ui/theme'
import { adsLib, type NativeAd } from './sdk'

/** Pub native en pleine page du fil, marquée « Sponsorisé » ; Google gère le toucher et le choix AdChoices. */
export function FeedAd({ ad, width, height, topInset }: { ad: NativeAd; width: number; height: number; topInset: number }) {
  const { t } = useT()
  const lib = adsLib()
  useEffect(() => {
    if (!lib) return
    const { CLICKED, IMPRESSION } = lib.NativeAdEventType
    const subs = [IMPRESSION, CLICKED].map(type => ad.addAdEventListener(type, () => track('screen', { detail: `feed_ad_${type}` })))
    return () => subs.forEach(s => s.remove())
  }, [ad, lib])
  if (!lib) return <View style={{ width, height, backgroundColor: colors.bg }} />
  const { NativeAdView, NativeAsset, NativeAssetType, NativeMediaView } = lib
  return (
    <View style={[styles.page, { width, height, paddingTop: topInset + 64 }]}>
      <NativeAdView nativeAd={ad} style={styles.ad}>
        <NativeMediaView resizeMode="contain" style={styles.media} />
        <View style={styles.text}>
          <Text style={styles.tag}>{t('ads.sponsored')}</Text>
          <NativeAsset assetType={NativeAssetType.HEADLINE}>
            <Text style={styles.headline} numberOfLines={2}>{ad.headline}</Text>
          </NativeAsset>
          {!!ad.body && (
            <NativeAsset assetType={NativeAssetType.BODY}>
              <Text style={styles.body} numberOfLines={3}>{ad.body}</Text>
            </NativeAsset>
          )}
          {!!ad.advertiser && (
            <NativeAsset assetType={NativeAssetType.ADVERTISER}>
              <Text style={styles.advertiser}>{ad.advertiser}</Text>
            </NativeAsset>
          )}
          {!!ad.callToAction && (
            <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
              <Text style={styles.cta}>{ad.callToAction}</Text>
            </NativeAsset>
          )}
        </View>
      </NativeAdView>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.bg, paddingHorizontal: 20, paddingBottom: 32 },
  ad: { flex: 1, gap: 20 },
  media: { width: '100%', flex: 1, minHeight: 160, aspectRatio: undefined, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.card },
  text: { gap: 8 },
  tag: { alignSelf: 'flex-start', color: colors.bg, backgroundColor: colors.mute, fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  headline: { color: colors.strong, fontSize: 22, fontFamily: fonts.title },
  body: { color: colors.text, fontSize: 15, lineHeight: 21 },
  advertiser: { color: colors.mute, fontSize: 13 },
  cta: { marginTop: 8, textAlign: 'center', color: colors.bg, backgroundColor: colors.strong, fontSize: 16, fontWeight: '600', paddingVertical: 14, borderRadius: 14, overflow: 'hidden' },
})
