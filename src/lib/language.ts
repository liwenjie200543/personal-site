export type SiteLanguage = 'zh-CN' | 'en'

export function languageHref(path: string, language: SiteLanguage) {
  if (!path.startsWith('/')) return path
  const base = path.replace(/^\/en(?=\/|[?#]|$)/, '') || '/'
  const route = base.startsWith('/') ? base : '/' + base
  if (!/^\/(?:[?#]|$|(?:about|friends|blog|projects)(?=[/?#]|$))/.test(route)) return path
  if (language === 'zh-CN') return route
  return '/en' + route.replace(/^\/(?=[?#]|$)/, '')
}
