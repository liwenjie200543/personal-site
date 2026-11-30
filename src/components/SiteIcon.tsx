const paths = {
  mark: 'M2 5l5 14 5-10 4 10 6-14',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  book: 'M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1z M12 6v14',
  branch: 'M7 7v10 M17 7c0 5-3 6-10 6 M9 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M19 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M9 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  code: 'm8 7-5 5 5 5 M16 7l5 5-5 5 M14 4l-4 16',
  activity: 'M2 13h5l3-8 4 14 3-7h5',
  layers: 'm3 7 9-4 9 4-9 4z M3 12l9 4 9-4 M3 17l9 4 9-4',
  moon: 'M20.5 14a8.5 8.5 0 0 1-10.8-10.5A9 9 0 1 0 20.5 14z',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5L19 19 M19 5l-1.5 1.5 M6.5 17.5 5 19',
} as const

export type SiteIconName = keyof typeof paths

export function SiteIcon({name}: {name: SiteIconName}) {
  return <svg className="site-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={name === 'mark' ? 2.8 : 1.7} strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]}/>
  </svg>
}

