const CALM = new Set(['home', 'library', 'community', 'create', 'me', 'song/[id]', 'saved', 'progress', 'settings', 'inbox', 'u/[handle]', 'welcome'])

/** Écrans où recharger ne fait rien perdre : ni partie, ni entraînement, ni saisie, ni achat en cours. */
export const canInterrupt = (screen: string | null) => screen !== null && CALM.has(screen)
