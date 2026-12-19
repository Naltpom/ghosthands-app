export const CARD_W = 1080
export const CARD_H = 1920

export interface CardText {
  title: string
  mode: string
  score: string
  stars: number
  rank: string | null
  call: string
  url: string
}

/** Lien de la fiche du morceau sur le site, ou l'accueil si le morceau n'a pas de fiche. */
export function songUrl(site: string, slug: string | undefined): string {
  return slug ? `${site}/s/${encodeURIComponent(slug)}` : site
}

/** Coupe un titre trop long en au plus deux lignes, la dernière terminée par « … » si le reste ne tient pas. */
export function wrapTitle(title: string, maxChars: number): string[] {
  const words = title.trim().split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const next = line ? `${line} ${w}` : w
    if (next.length <= maxChars || !line) { line = next; continue }
    lines.push(line)
    line = w
    if (lines.length === 2) break
  }
  if (lines.length < 2 && line) lines.push(line)
  else if (line && lines.length === 2) lines[1] = `${lines[1].slice(0, maxChars - 1)}…`
  return lines.map(l => (l.length > maxChars ? `${l.slice(0, maxChars - 1)}…` : l))
}

/** Points d'une étoile à cinq branches centrée en (cx, cy). */
export function starPoints(cx: number, cy: number, r: number): [number, number][] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const d = i % 2 ? r * 0.45 : r
    return [cx + d * Math.cos(a), cy + d * Math.sin(a)]
  })
}
