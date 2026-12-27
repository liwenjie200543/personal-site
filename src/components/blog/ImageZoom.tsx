import type { ReactNode } from 'react'

export function ImageZoom({ src, alt, en = false, children }: { src: string; alt: string; en?: boolean; children: ReactNode }) {
  return <a className="zoom-link" href={src} aria-label={en ? 'Enlarge: ' + alt : '放大查看：' + alt}>
    {children}<span className="zoom-hint" aria-hidden="true">{en ? 'Enlarge' : '放大'}</span>
  </a>
}
