import Constants from 'expo-constants'

export const API_URL: string = (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl || 'https://music.chapote.fr'
export const PRO_PRODUCT_ID = 'ghosthands_pro'
export const RETURN_URL = 'ghosthands://auth'
export const SITE_URL = 'https://music.chapote.fr'
export const DELETE_ACCOUNT_URL = `${SITE_URL}/account/delete`
export const CONTACT_EMAIL = 'contact@chapote.fr'
export const PLAY_SUBSCRIPTIONS_URL = `https://play.google.com/store/account/subscriptions?sku=${PRO_PRODUCT_ID}&package=fr.chapote.ghosthands`
