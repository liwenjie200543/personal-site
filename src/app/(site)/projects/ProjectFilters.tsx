'use client'

import { ChevronDown, ListFilter } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

type Props = { label: string; current: string; children: ReactNode }

export function ProjectFilters({ label, current, children }: Props) {
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const popover = menu.current
    if (!trigger.current || !popover?.hidePopover) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width === 0) popover.hidePopover()
    })
    observer.observe(trigger.current)
    return () => observer.disconnect()
  }, [])

  return <nav className="project-filters filters" aria-label={label} onBlur={event => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
      menu.current?.hidePopover?.()
    }
  }}>
    {children}
    <button ref={trigger} type="button" popoverTarget="project-categories" aria-label={label + ' ' + current}>
      <ListFilter size={20} aria-hidden="true"/>
      <span>{current}</span>
      <ChevronDown size={16} aria-hidden="true"/>
    </button>
    <div id="project-categories" ref={menu} popover="auto" onClick={event => {
      if ((event.target as Element).closest('a')) event.currentTarget.hidePopover()
    }}>
      {children}
    </div>
  </nav>
}
