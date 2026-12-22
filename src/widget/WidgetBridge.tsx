import { useEffect } from 'react'
import { homeWidgets } from '../../modules/home-widgets'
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
    homeWidgets.setState(JSON.stringify(widgetState(user ? progress : null, t, lang)))
  }, [ready, user, progress, t, lang])

  return null
}
