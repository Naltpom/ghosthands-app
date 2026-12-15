import { router } from 'expo-router'
import { useEffect } from 'react'

// Le lien de retour ghosthands://auth ouvre aussi cette route : le code est lu par signIn (expo-web-browser), l'écran
// rend seulement la main à celui d'où la connexion est partie.
export default function AuthReturn() {
  useEffect(() => {
    if (router.canGoBack()) router.back()
    else router.replace('/')
  }, [])
  return null
}
