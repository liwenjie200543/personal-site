'use client'

import { useEffect, useId, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { ControlHint } from './ControlHint'
import { SiteIcon } from './SiteIcon'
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

function openManualCopy(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return
  dialog.showModal()
  const field = dialog.querySelector('textarea')
  field?.focus()
  field?.select()
}

export function CopyButton({ text, label, iconOnly = false, en = false }: { text: string; label: string; iconOnly?: boolean; en?: boolean }) {
  const [copies, setCopies] = useState(0)
  const [manual, setManual] = useState(false)
  // The ref is assigned when React commits this button and its handler.
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null)
  const titleId = useId()
  const helpId = useId()

  useEffect(() => {
    if (!copies) return
    const timer = window.setTimeout(() => setCopies(0), 2500)
    return () => window.clearTimeout(timer)
  }, [copies])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopies(count => count + 1)
    } catch {
      setCopies(0)
      setManual(true)
    }
  }

  return <>
    <span className="copy-control">
      <button type="button" ref={setTrigger} disabled={!trigger} className={iconOnly ? 'copy-icon' : 'text-button'}
        data-copy-text={text}
        aria-label={iconOnly ? label : undefined} title={iconOnly ? label : undefined} onClick={copy}>
        {iconOnly ? <SiteIcon name="copy"/> : label}
      </button>
      <span role="status">{copies > 0 && <span key={copies}>{en ? 'Copied' : '已复制'}</span>}</span>
    </span>
    {manual && <dialog className="copy-dialog" ref={openManualCopy}
      aria-labelledby={titleId} aria-describedby={helpId}
      onClose={() => { setManual(false); trigger?.focus() }}>
      <h2 id={titleId}>{en ? 'Copy manually' : '手动' + label}</h2>
      <p id={helpId}>{en ? 'The text is selected. Press Ctrl+C (⌘C on Mac), or touch and hold the selection and choose Copy.' : '原文已选中。按 Ctrl+C（Mac 用 ⌘C）复制，手机上可长按选中文字并选择“复制”。'}</p>
      <textarea aria-label={en ? 'Text to copy' : '待复制的原文'} aria-describedby={helpId} readOnly
        rows={text.includes('\n') ? 6 : 3} value={text}/>
      <form method="dialog"><button className="copy-dismiss" type="submit">{en ? 'Done' : '完成'}</button></form>
    </dialog>}
  </>
}
