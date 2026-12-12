const paths = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18z',
  external: 'M14 3h7v7 M21 3l-11 11 M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
  linkedin: 'M4 4h16v16H4z M8 11v6 M8 7.5v.1 M12 17v-6 M12 13.5a2.5 2.5 0 0 1 5 0V17',
  mail: 'M3 5h18v14H3z M3 6l9 7 9-7',
  rss: 'M4 4a16 16 0 0 1 16 16 M4 10a10 10 0 0 1 10 10 M7 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  copy: 'M8 8h12v13H8z M16 5V3H3v14h2',
  github: 'M9 19c-5 1.5-5-2.5-7-3 M16 22v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22',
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
    stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]}/>
  </svg>
}
