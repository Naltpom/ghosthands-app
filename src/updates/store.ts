export type Store = 'android' | 'ios'
export type Releases = Partial<Record<Store, { build: number; version: string }>>

const PACKAGE = 'fr.chapote.ghosthands'
const APP_STORE_ID = '6847712422'

/** Vrai quand le store a un build plus récent que celui installé (build inconnu : jamais). */
export function isOutdated(installed: string | null | undefined, store: Store, releases: Releases): boolean {
  const own = Number(installed)
  const latest = releases[store]?.build
  return Number.isInteger(own) && own > 0 && typeof latest === 'number' && latest > own
}

/** Bêta Android sur le test fermé : groupe public à rejoindre, page du test à accepter, ancien test interne à quitter. */
export const ALPHA_LINKS = {
  group: 'https://groups.google.com/g/ghosthands-beta',
  test: `https://play.google.com/apps/testing/${PACKAGE}`,
  old: 'https://play.google.com/apps/internaltest/4701662395411152133',
}

/** Lien de l'app dans son store : l'appli du store d'abord, la page web sinon. */
export function storeLinks(store: Store): [string, string] {
  return store === 'ios'
    ? [`itms-apps://apps.apple.com/app/id${APP_STORE_ID}`, `https://apps.apple.com/app/id${APP_STORE_ID}`]
    : [`market://details?id=${PACKAGE}`, `https://play.google.com/store/apps/details?id=${PACKAGE}`]
}
