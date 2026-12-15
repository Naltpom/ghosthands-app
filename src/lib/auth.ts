import * as Crypto from 'expo-crypto'
import { Platform } from 'react-native'
import * as WebBrowser from 'expo-web-browser'
import { publicCall, saveSession, type User } from './api'
import { API_URL, RETURN_URL } from './config'

function base64url(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function param(url: string, name: string): string | null {
  const query = url.split('?')[1] ?? ''
  for (const pair of query.split('&')) {
    const [k, v] = pair.split('=')
    if (k === name) return decodeURIComponent(v ?? '')
  }
  return null
}

/** Navigateur intégré -> page « Allow » de music.chapote.fr -> retour ghosthands://auth avec un code (PKCE). */
export async function signIn(): Promise<User | null> {
  const verifier = base64url(Crypto.getRandomBytes(48))
  const digest = await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, new TextEncoder().encode(verifier))
  const challenge = base64url(new Uint8Array(digest))
  const state = base64url(Crypto.getRandomBytes(12))
  const url = `${API_URL}/api/music/app/connect?` + new URLSearchParams({ redirect_uri: RETURN_URL, challenge, state }).toString()
  const result = await WebBrowser.openAuthSessionAsync(url, RETURN_URL)
  if (result.type !== 'success') return null
  const code = param(result.url, 'code')
  if (!code || param(result.url, 'state') !== state) return null
  const out = await publicCall<{ refresh_token: string; access_token: string; expires_in: number; user: User }>(
    '/api/music/app/token', { method: 'POST', body: JSON.stringify({ code, verifier, platform: Platform.OS }) })
  await saveSession(out.refresh_token, out.access_token, out.expires_in)
  return out.user
}
