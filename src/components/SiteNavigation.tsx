'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { currentNavigationIndex } from '../lib/navigation'

type LinkItem = { label:string; url:string; id?:string | null }

export function SiteNavigation({links,origin,en}: {links:LinkItem[];origin:string;en:boolean}) {
  const pathname = usePathname()
  const index = currentNavigationIndex(links, pathname, origin)
  return <nav aria-label={en ? 'Main navigation' : '主导航'}>{links.map((link,i)=>{
    const exact = i === index && new URL(link.url,origin).pathname.replace(/\/$/,'') === pathname.replace(/\/$/,'')
    return <Link key={link.id || link.url} href={link.url}
      aria-current={i===index ? exact ? 'page' : 'location' : undefined}>{link.label}</Link>
  })}</nav>
}
