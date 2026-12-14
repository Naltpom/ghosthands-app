import Constants from 'expo-constants'

export const API_URL: string = (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl || 'https://music.chapote.fr'
export const PRO_PRODUCT_ID = 'ghosthands_pro'
export const RETURN_URL = 'ghosthands://auth'
export const DELETE_ACCOUNT_URL = 'https://music.chapote.fr/account/delete'
