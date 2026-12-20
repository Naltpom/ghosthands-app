type Param = string | number | undefined
/** Chaîne de requête sans les paramètres vides ; un tableau répète la clé (`level=2&level=4`). */
export const qs = (params: Record<string, Param | Param[]>) => Object.entries(params)
  .flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).filter(x => x !== undefined && x !== '').map(x => `${k}=${encodeURIComponent(String(x))}`))
  .join('&')
