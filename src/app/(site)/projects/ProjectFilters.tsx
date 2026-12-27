'use client'

import { ChevronDown, ListFilter } from 'lucide-react'
import { useRef, type ReactNode } from 'react'

type Props = { label: string; current: string; children: ReactNode }

export function ProjectFilters({ label, current, children }: Props) {
  const menu = useRef<HTMLDivElement>(null)

  return <nav className="project-filters filters" aria-label={label} onBlur={event => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
      menu.current?.hidePopover?.()
    }
  }}>
    {children}
    <button type="button" popoverTarget="project-categories" aria-label={label + ' ' + current}>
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
