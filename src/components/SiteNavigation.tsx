'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRef, useState, useSyncExternalStore } from 'react'
import { currentNavigationIndex } from '../lib/navigation'

type LinkItem = { label:string; url:string; id?:string | null }
const subscribe = () => () => {}

export function SiteNavigation({links,origin,en}: {links:LinkItem[];origin:string;en:boolean}) {
  const pathname = usePathname()
  const index = currentNavigationIndex(links, pathname, origin)
  const [open, setOpen] = useState(false)
  const ready = useSyncExternalStore(subscribe, () => true, () => false)
  const toggle = useRef<HTMLButtonElement>(null)
  return <div className="navigation-shell" data-ready={ready} data-open={open} onKeyDown={event => {
    if (event.key === 'Escape' && open) { setOpen(false); toggle.current?.focus() }
  }}>
    <button ref={toggle} disabled={!ready} className="menu-toggle" aria-label={en ? 'Menu' : '菜单'} aria-controls="site-navigation" aria-expanded={open} onClick={()=>setOpen(!open)}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'}/></svg>
    </button>
    <nav id="site-navigation" aria-label={en ? 'Main navigation' : '主导航'}>{links.map((link,i)=>{
    const exact = i === index && new URL(link.url,origin).pathname.replace(/\/$/,'') === pathname.replace(/\/$/,'')
    return <Link key={link.id || link.url} href={link.url} onClick={()=>setOpen(false)}
      aria-current={i===index ? exact ? 'page' : 'location' : undefined}>{link.label}</Link>
  })}</nav></div>
}
