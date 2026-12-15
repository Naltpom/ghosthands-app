import type { Entitlement } from './api'

/** Ce que l'abonnement ouvre : jouer tous les morceaux (joueur ou créateur), créer (créateur). */
export const canPlayAll = (e: Entitlement): boolean => e.pro || e.plan === 'player'
export const canCreate = (e: Entitlement): boolean => e.pro
