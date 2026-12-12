type NavigationLink = { url: string }

export function currentNavigationIndex(links: NavigationLink[], pathname: string, origin: string) {
  const currentPath = pathname.replace(/\/$/, '') || '/'
  let selected = -1
  let bestLength = -1
  for (const [index, link] of links.entries()) {
    let destination: URL
    try { destination = new URL(link.url,origin) } catch { continue }
    if (destination.origin !== origin || destination.hash || destination.search) continue
    const target = destination.pathname.replace(/\/$/, '') || '/'
    const isHome = target === '/' || target === '/en'
    const matches = currentPath === target || (!isHome && currentPath.startsWith(target + '/'))
    if (matches && target.length > bestLength) {
      selected = index
      bestLength = target.length
    }
  }
  return selected
}
