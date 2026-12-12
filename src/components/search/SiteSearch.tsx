'use client'

import { useEffect, useRef } from 'react'
import { ControlHint } from '../ControlHint'
import { attachSearch } from './search.js'
import './search.css'

function Magnifier() {
  return <svg className="site-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
    <circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>
  </svg>
}

export function SiteSearch({ en }: { en: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => attachSearch(root.current!), [en])

  const label = en ? 'Search this site' : '站内搜索'
  return (
    <div className="site-search" ref={root}>
      <ControlHint text={label}>
        <button type="button" className="search-trigger" disabled
          aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k">
          <Magnifier/><span className="sr-only">{label}</span><kbd>Ctrl K</kbd>
        </button>
      </ControlHint>
      <dialog className="search-dialog" aria-label={label}>
        <div className="search-bar">
          <Magnifier/>
          <input type="text" role="combobox" aria-label={label} autoComplete="off" spellCheck="false"
            aria-controls="search-results" aria-expanded="true" aria-autocomplete="list"
            placeholder={en ? 'Search this site' : '搜索作品、文章和页面'}/>
          <button type="button" className="search-close" aria-label={en ? 'Close search' : '关闭搜索'}>
            <svg className="site-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m6 6 12 12M6 18 18 6"/></svg>
          </button>
        </div>
        <div id="search-results" role="listbox" aria-label={en ? 'Search results' : '搜索结果'}/>
        <p role="status" className="search-status"/>
        <div className="search-help" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd> {en ? 'Select' : '选择'}</span>
          <span><kbd>Enter</kbd> {en ? 'Open' : '打开'}</span>
          <span><kbd>Esc</kbd> {en ? 'Close' : '关闭'}</span>
        </div>
      </dialog>
    </div>
  )
}
