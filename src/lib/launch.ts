type Source = 'gates' | 'store'

const settle = {} as Record<Source, (shown: boolean) => void>
const settled = Promise.all((['gates', 'store'] as const).map(s => new Promise<boolean>(resolve => { settle[s] = resolve })))

/** L'accueil guidé et la fenêtre du store disent, une fois par lancement, s'ils ont ouvert quelque chose. */
export const launchChecked = (source: Source, shown: boolean) => settle[source](shown)

/** Vrai quand aucun des deux n'a rien ouvert : une demande moins urgente peut s'afficher sans s'empiler. */
export const launchQuiet = () => settled.then(shown => !shown.some(Boolean))
