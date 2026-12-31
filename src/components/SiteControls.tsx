'use client'

import { useEffect, useState } from 'react'
import { Check, Moon, Sun } from 'lucide-react'
import { ControlHint } from './ControlHint'
import { SiteIcon } from './SiteIcon'
import { attachCopy } from './copy.js'
import { themePreference, themeStorageKey } from '../lib/theme'

export function ThemeSwitch({ en = false }: { en?: boolean }) {
  const [dark, setDark] = useState<boolean | null>(null)
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => {
      let preferred = themePreference(document.documentElement.dataset.theme ?? null)
      try { preferred = themePreference(localStorage.getItem(themeStorageKey)) } catch {}
      if (preferred) document.documentElement.dataset.theme = preferred
      else delete document.documentElement.dataset.theme
      setDark(preferred ? preferred === 'dark' : query.matches)
    }
    sync()
    query.addEventListener('change', sync)
    window.addEventListener('storage', sync)
    return () => {
      query.removeEventListener('change', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])
  const hint = dark ? (en ? 'Switch to light mode' : '切换到浅色模式') : (en ? 'Switch to dark mode' : '切换到深色模式')
  return <ControlHint text={hint}><button className="theme-button" aria-label={en ? 'Dark mode' : '深色模式'} aria-pressed={dark ?? false} disabled={dark === null} onClick={() => {
    const next = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem(themeStorageKey, next) } catch {}
    setDark(!dark)
  }}><span className="theme-moon"><Moon aria-hidden="true"/></span><span className="theme-sun"><Sun aria-hidden="true"/></span></button></ControlHint>
}

export function CopyButton({ text, label, iconOnly = false, en = false }: { text: string; label: string; iconOnly?: boolean; en?: boolean }) {
  return <span className="copy-control">
    <button type="button" ref={attachCopy} disabled className={iconOnly ? 'copy-icon' : 'text-button'}
      data-copy-text={text} data-copy-title={en ? label + ' manually' : '手动' + label}
      aria-label={iconOnly ? label : undefined} title={iconOnly ? label : undefined}>
      {iconOnly ? <><SiteIcon name="copy"/><Check aria-hidden="true"/></> : label}
    </button>
    <span role="status" className={iconOnly ? 'sr-only' : undefined} data-copied={en ? 'Copied' : '已复制'}/>
  </span>
}
