type Source = 'gates' | 'store'

const settle = {} as Record<Source, (shown: boolean) => void>
const wait = (s: Source) => new Promise<boolean>(resolve => { settle[s] = resolve })

/** Fenêtre du store inutile à ce lancement, ou refermée : une autre peut s'ouvrir sans s'empiler. */
export const storeDone = wait('store')

const settled = Promise.all([wait('gates'), storeDone])

/** L'ouverture (connexion, pseudo, accueil guidé) et la fenêtre du store, une fois celle-ci refermée, disent une fois
 * par lancement si elles ont montré quelque chose. */
export const launchChecked = (source: Source, shown: boolean) => settle[source](shown)

/** Vrai quand aucun des deux n'a rien ouvert : une demande moins urgente peut s'afficher sans s'empiler. */
export const launchQuiet = () => settled.then(shown => !shown.some(Boolean))
