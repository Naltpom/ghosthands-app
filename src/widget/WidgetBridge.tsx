import { useEffect } from 'react'
import { homeWidgets } from '../../modules/home-widgets'
import { hasSession } from '../lib/api'
import { useSession } from '../lib/session'
import { useT } from '../lib/usePrefs'
import { refreshProgress, useProgress } from '../progress/store'
import { widgetState } from './model'

/** Tient les widgets à jour : à chaque changement de série, de langue ou de compte. */
export function WidgetBridge() {
  const { user, ready } = useSession()
  const progress = useProgress()
  const { t, lang } = useT()

  // L'app ouverte par un widget n'affiche pas l'accueil, qui charge d'habitude la progression.
  useEffect(() => { if (homeWidgets && user) void refreshProgress() }, [user])

  useEffect(() => {
    if (!homeWidgets || !ready || (user && !progress)) return
    let stale = false
    const save = (p: typeof progress) => homeWidgets?.setState(JSON.stringify(widgetState(p, t, lang)))
    // Sans réseau au lancement, le compte est inconnu alors que la session existe : les widgets gardent leur état.
    if (user) save(progress)
    else void hasSession().then(has => { if (!has && !stale) save(null) })
    return () => { stale = true }
  }, [ready, user, progress, t, lang])

  return null
}
