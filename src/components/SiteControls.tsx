'use client'

import { useEffect, useState } from 'react'

export function ThemeSwitch() {
  const [dark, setDark] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => {
      let saved: string | null = null
      try { saved = localStorage.getItem('theme') } catch {}
      const enabled = saved ? saved === 'dark' : query.matches
      document.documentElement.dataset.theme = enabled ? 'dark' : 'light'
      setDark(enabled)
    }
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])
  return <button className="theme-button" aria-label="深色模式" aria-pressed={dark} onClick={() => {
    const next = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('theme', next) } catch {}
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
