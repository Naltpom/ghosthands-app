import Constants from 'expo-constants'

export const API_URL: string = (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl || 'https://music.chapote.fr'
/** Abonnements Google Play : joueur (tout jouer) et créateur (tout jouer, éditeur, import, remix). */
export const PRODUCTS = { player: 'ghosthands_player', creator: 'ghosthands_pro' } as const
export const RETURN_URL = 'ghosthands://auth'
export const SITE_URL = 'https://music.chapote.fr'
export const DELETE_ACCOUNT_URL = `${SITE_URL}/account/delete`
export const CONTACT_EMAIL = 'contact@chapote.fr'
export const playSubscriptionsUrl = (productId?: string) =>
  `https://play.google.com/store/account/subscriptions?${productId ? `sku=${productId}&` : ''}package=fr.chapote.ghosthands`
