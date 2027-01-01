import { useUpdates } from 'expo-updates'
import { router } from 'expo-router'
import { useEffect, useRef } from 'react'
import { useSession } from '../lib/session'
import { useSheetOpen } from '../ui/openSheets'
import { canInterrupt } from '../updates/interrupt'

/** Laisse passer un écran qui s'ouvre juste après (pseudo, accueil guidé, moment fort, morceau choisi à l'accueil). */
const SETTLE_MS = 600

/** Annonce du numéro d'inscrit, une fois par compte, sur un écran calme et sans autre fenêtre ; aux admins seulement tant
 * que le film n'est pas validé sur téléphone. `clear` : connexion, pseudo et fenêtre du store ont eu leur tour. */
export function useMemberWelcome(clear: boolean, screen: string | null) {
  const { user, member, admin } = useSession()
  const { isUpdatePending } = useUpdates()
  const sheetOpen = useSheetOpen()
  const shownTo = useRef<number | null>(null)
  const due = admin && clear && !!user && !!member && !member.seen && !isUpdatePending && !sheetOpen && screen !== 'welcome' && canInterrupt(screen)

  useEffect(() => {
    if (!due || !user || shownTo.current === user.id) return
    const timer = setTimeout(() => {
      shownTo.current = user.id
      router.push('/joined')
    }, SETTLE_MS)
    return () => clearTimeout(timer)
  }, [due, user?.id])
}
