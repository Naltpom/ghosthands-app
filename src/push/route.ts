/** Chemin de l'app porté par une notification ; tout autre lien est ignoré. */
export function routeOf(data: unknown): string | null {
  const url = (data as { url?: unknown } | null)?.url
  return typeof url === 'string' && (/^\/(community|inbox|u)\/[\w.-]+$/.test(url) || /^\/game\/\d+(\?(source=community&)?level=[a-z]+)?$/.test(url)
    || url === '/' || url === '/pro' || url === '/me' || url === '/settings/moderation' || url === '/feedback' || url === '/feedbacks') ? url : null
}
