'use client'

import { useServerInsertedHTML } from 'next/navigation'
import { useRef } from 'react'

const initialViewScript = `{
  const observer = new MutationObserver(() => {
    const list = document.querySelector('.project-view input[value=list]')
    if (!list) return
    observer.disconnect()
    list.closest('fieldset').oninput = ({ target }) => {
      try { localStorage.setItem(target.name, target.value) } catch {}
    }
    try { if (localStorage.getItem(list.name) === list.value) list.checked = true } catch {}
  })
  observer.observe(document, { childList: true, subtree: true })
  document.addEventListener('readystatechange', () => observer.disconnect(), { once: true })
}`

const views = [
  { value: 'grid', zh: '网格视图', en: 'Grid view', path: 'M2 2h6v6H2zM12 2h6v6h-6zM2 12h6v6H2zM12 12h6v6h-6z' },
  { value: 'list', zh: '紧凑列表', en: 'Compact list', path: 'M2 4h2m4 0h10M2 10h2m4 0h10M2 16h2m4 0h10' },
]

function restoreView(group: HTMLFieldSetElement | null) {
  if (!group) return
  if (group.oninput) {
    group.oninput = null
    return
  }
  try {
    const saved = localStorage.getItem('project-view')
    group.querySelectorAll('input').forEach(input => {
      if (input.value === saved) input.checked = true
    })
  } catch {}
}

export function ProjectViewSwitch({ en }: { en: boolean }) {
  const inserted = useRef(false)
  useServerInsertedHTML(() => {
    if (inserted.current) return null
    inserted.current = true
    return <script dangerouslySetInnerHTML={{ __html: initialViewScript }}/>
  })

  return (
    <fieldset ref={restoreView} className="project-view">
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
