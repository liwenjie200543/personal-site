'use client'

import { Search, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { attachSearch } from './search.js'
import './search.css'

export function SiteSearch({ en }: { en: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => attachSearch(root.current!), [en])

  const label = en ? 'Search this site' : '站内搜索'
  return (
    <div className="site-search" ref={root}>
      <button type="button" className="search-trigger" disabled
        aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k" title={label}>
        <Search className="site-icon" aria-hidden="true"/><span className="sr-only">{label}</span><kbd>Ctrl K</kbd>
      </button>
      <dialog className="search-dialog" aria-label={label}>
        <div className="search-bar">
          <Search className="site-icon" aria-hidden="true"/>
          <input type="text" role="combobox" aria-label={label} autoComplete="off" spellCheck="false"
            aria-controls="search-results" aria-expanded="false" aria-autocomplete="list"
            placeholder={en ? 'Search…' : '搜索…'}/>
          <button type="button" className="search-close" aria-label={en ? 'Close search' : '关闭搜索'}>
            <X className="site-icon" aria-hidden="true"/>
          </button>
        </div>
        <div id="search-results" role="listbox" aria-label={en ? 'Search results' : '搜索结果'}/>
        <div className="search-feedback">
          <p role="status" className="search-status"/>
          <button type="button" className="search-retry" hidden>{en ? 'Retry' : '重试'}</button>
        </div>
        <div className="search-help" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd> {en ? 'Select' : '选择'}</span>
          <span><kbd>Enter</kbd> {en ? 'Open' : '打开'}</span>
          <span><kbd>Esc</kbd> {en ? 'Close' : '关闭'}</span>
        </div>
      </dialog>
    </div>
  )
}
