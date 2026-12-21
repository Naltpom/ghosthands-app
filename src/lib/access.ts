import type { Entitlement } from './api'

/** Ce qu'un abonnement Joueur ou Créateur ouvre : tous les morceaux en entier, la boucle et « Mute my part ». */
export const canPlayAll = (e: Entitlement): boolean => e.pro || e.plan === 'player'
