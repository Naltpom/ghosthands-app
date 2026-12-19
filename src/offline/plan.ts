/** Morceaux à télécharger (favoris absents du téléphone ou gardés en aperçu alors que l'élève peut tout jouer) et
 * fichiers à effacer (plus en favori). */
export function syncPlan(favorites: number[], saved: Map<number, boolean>, playAll: boolean): { fetch: number[]; drop: number[] } {
  const want = new Set(favorites)
  return {
    fetch: favorites.filter(id => !saved.has(id) || (playAll && saved.get(id) === false)),
    drop: [...saved.keys()].filter(id => !want.has(id)),
  }
}
