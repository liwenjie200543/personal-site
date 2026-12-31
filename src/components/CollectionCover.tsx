import type { CSSProperties, ReactNode } from 'react'
import './collection-cover.css'

type Props = {
  title: string
  image: 'harbour' | 'journal'
  parent?: ReactNode
  children: ReactNode
}

export function CollectionCover({ title, image, parent, children }: Props) {
  const painting: CSSProperties & Record<'--cover-day' | '--cover-night', `url(${string})`> = {
    '--cover-day': `url(/images/${image}.webp)`,
    '--cover-night': `url(/images/${image}-night.webp)`,
  }

  return (
    <header className="collection-cover">
      <div aria-hidden="true" className="cover-painting" style={painting}/>
      {parent && <div className="cover-parent">{parent}</div>}
      <h1>{title}</h1>
      <div className="cover-meta">{children}</div>
    </header>
  )
}
