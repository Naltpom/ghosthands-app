import { Platform, TurboModuleRegistry } from 'react-native'
import { customData, type Reward } from './reward'

type Lib = typeof import('react-native-google-mobile-ads')

const UNITS: Record<'android' | 'ios', Record<Reward['kind'], string>> = {
  android: { song: 'ca-app-pub-9475470822149471/4543756256', run: 'ca-app-pub-9475470822149471/9478865656' },
  ios: { song: 'ca-app-pub-9475470822149471/3039102896', run: 'ca-app-pub-9475470822149471/2739719998' },
}
// iOS attend l'acceptation de la version en revue, qui a été décrite à Apple sans publicité.
const PLATFORMS = new Set(['android'])

let lib: Lib | null | undefined
let ready: Promise<boolean> | null = null

/** Le module natif n'existe que dans les builds qui l'embarquent : une mise à jour à distance arrive aussi sur les
 * builds plus anciens, où l'importer planterait l'app. */
function load(): Lib | null {
  if (lib === undefined) {
    lib = PLATFORMS.has(Platform.OS) && TurboModuleRegistry.get('RNGoogleMobileAdsModule')
      ? (require('react-native-google-mobile-ads') as Lib) : null
  }
  return lib
}

export const adsAvailable = (): boolean => load() !== null

/** Demande le consentement (message RGPD de Google, montré une fois si la loi l'exige) puis démarre le SDK. */
function prepare(ads: Lib): Promise<boolean> {
  ready ??= ads.AdsConsent.gatherConsent()
    .then(info => info.canRequestAds && ads.default().initialize().then(() => true))
    .catch(() => false)
    .then(ok => { if (!ok) ready = null; return ok })
  return ready
}

export type Watched = 'earned' | 'closed' | 'unavailable'

/** Montre une pub récompensée. Après un refus du consentement, Google n'a parfois aucune pub à donner. */
export async function showRewarded(reward: Reward, userId: number, test: boolean): Promise<Watched> {
  const ads = load()
  if (!ads || !(await prepare(ads))) return 'unavailable'
  const unit = test || __DEV__ ? ads.TestIds.REWARDED : UNITS[Platform.OS as 'android' | 'ios'][reward.kind]
  const ad = ads.RewardedAd.createForAdRequest(unit, {
    serverSideVerificationOptions: { userId: String(userId), customData: customData(reward) },
  })
  return new Promise(resolve => {
    let earned = false
    let shown = false
    const off = [
      ad.addAdEventListener(ads.RewardedAdEventType.LOADED, () => { shown = true; void ad.show().catch(() => done()) }),
      ad.addAdEventListener(ads.RewardedAdEventType.EARNED_REWARD, () => { earned = true }),
      ad.addAdEventListener(ads.AdEventType.CLOSED, () => done()),
      ad.addAdEventListener(ads.AdEventType.ERROR, () => done()),
    ]
    function done() { off.forEach(f => f()); resolve(earned ? 'earned' : shown ? 'closed' : 'unavailable') }
    ad.load()
  })
}

/** Le bouton « Choix de confidentialité » n'est dû qu'aux comptes que le message RGPD concerne. */
export async function privacyChoicesNeeded(): Promise<boolean> {
  const ads = load()
  if (!ads) return false
  const info = await ads.AdsConsent.requestInfoUpdate().catch(() => null)
  return info?.privacyOptionsRequirementStatus === ads.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED
}

export async function showPrivacyChoices(): Promise<void> {
  await load()?.AdsConsent.showPrivacyOptionsForm().catch(() => {})
}

type NativeAd = import('react-native-google-mobile-ads').NativeAd

/** Charge une pub native du fil ; null si le SDK, le consentement ou Google n'en donnent pas. */
export async function loadNativeAd(unit: string | null, test: boolean): Promise<NativeAd | null> {
  const ads = load()
  if (!ads || !(await prepare(ads))) return null
  return ads.NativeAd.createForAdRequest(test || __DEV__ || !unit ? ads.TestIds.NATIVE : unit, { startVideoMuted: true })
    .catch(() => null)
}

export const adsLib = (): Lib | null => load()
export type { NativeAd }
