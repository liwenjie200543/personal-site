'use client'

import { useLayoutEffect, useRef } from 'react'

const views = [
  { value: 'grid', zh: '网格视图', en: 'Grid view', path: 'M2 2h6v6H2zM12 2h6v6h-6zM2 12h6v6H2zM12 12h6v6h-6z' },
  { value: 'list', zh: '紧凑列表', en: 'Compact list', path: 'M2 4h2m4 0h10M2 10h2m4 0h10M2 16h2m4 0h10' },
]

// Native radio buttons and CSS handle the layout even before hydration.
export function ProjectViewSwitch({ en }: { en: boolean }) {
  const group = useRef<HTMLFieldSetElement>(null)

  useLayoutEffect(() => {
    try {
      const saved = localStorage.getItem('project-view')
      group.current?.querySelectorAll('input').forEach(input => {
        if (input.value === saved) input.checked = true
      })
    } catch { /* Keep the current selection when storage is unavailable. */ }
  }, [])

  return (
    <fieldset ref={group} className="project-view">
      <legend className="sr-only">{en ? 'Project layout' : '作品视图'}</legend>
      {views.map(view => {
        const label = en ? view.en : view.zh
        return (
          <label key={view.value} title={label}>
            <input type="radio" name="project-view" value={view.value} aria-label={label}
              defaultChecked={view.value === 'grid'} onInput={({ currentTarget }) => {
                try { localStorage.setItem(currentTarget.name, currentTarget.value) } catch {}
              }}/>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"
              stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d={view.path}/>
            </svg>
          </label>
        )
      })}
    </fieldset>
  )
}
