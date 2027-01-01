/** Chemin de l'app porté par une notification ; tout autre lien est ignoré. L'API nomme `/me` la page du compte ;
 * `/feedback` annonce une réponse, donc l'écran s'ouvre sur les avis déjà envoyés. */
export function routeOf(data: unknown): string | null {
  const url = (data as { url?: unknown } | null)?.url
  if (url === '/me') return '/settings'
  if (url === '/feedback') return '/feedback?mine=1'
  return typeof url === 'string' && (/^\/(community|inbox|u)\/[\w.-]+$/.test(url) || /^\/game\/\d+(\?(source=community&)?level=[a-z]+)?$/.test(url)
    || url === '/' || url === '/pro' || url === '/settings/moderation' || url === '/feedbacks') ? url : null
}
