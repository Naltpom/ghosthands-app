import Constants from 'expo-constants'

export const API_URL: string = (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl || 'https://music.chapote.fr'
/** Abonnements Google Play : joueur (tout jouer) et créateur (tout jouer, éditeur, import, remix). */
export const PRODUCTS = { player: 'ghosthands_player', creator: 'ghosthands_pro' } as const
/** App Store : un produit par durée, tous dans le même groupe d'abonnements (Créateur au-dessus de Joueur), pour
 * qu'Apple fasse lui-même le passage d'un niveau à l'autre. */
const IOS = 'fr.chapote.ghosthands'
export const IOS_PRODUCTS = {
  player: [`${IOS}.player.monthly`, `${IOS}.player.yearly`],
  creator: [`${IOS}.pro.monthly`, `${IOS}.pro.yearly`],
} as const
export const APPLE_SUBSCRIPTIONS_URL = 'https://apps.apple.com/account/subscriptions'
export const RETURN_URL = 'ghosthands://auth'
export const SITE_URL = 'https://music.chapote.fr'
export const DELETE_ACCOUNT_URL = `${SITE_URL}/account/delete`
export const CONTACT_EMAIL = 'contact@chapote.fr'
export const playSubscriptionsUrl = (productId?: string) =>
  `https://play.google.com/store/account/subscriptions?${productId ? `sku=${productId}&` : ''}package=fr.chapote.ghosthands`
