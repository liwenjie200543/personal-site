'use client'

import { useEffect, useState } from 'react'
import { themePreference, themeStorageKey } from '../lib/theme'

export function ThemeSwitch() {
  const [dark, setDark] = useState(false)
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
  return <button className="theme-button" aria-label="深色模式" aria-pressed={dark} onClick={() => {
    const next = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem(themeStorageKey, next) } catch {}
    setDark(!dark)
  }}><span aria-hidden="true">{dark ? '☀' : '◐'}</span></button>
}

export function CopyButton({text, label}: {text:string;label:string}) {
  const [state, setState] = useState('')
  return <button type="button" className="text-button" onClick={async () => {
    try { await navigator.clipboard.writeText(text); setState('已复制') }
    catch { setState('请手动复制') }
  }}><span aria-live="polite">{state || label}</span></button>
}
