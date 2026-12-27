import type { ReactNode } from 'react'
import './collection-cover.css'

type Props = {
  title: string
  image: 'harbour' | 'journal'
  parent?: ReactNode
  children: ReactNode
}

// Content stays in the document even with images or JavaScript turned off.
export function CollectionCover({ title, image, parent, children }: Props) {
  return (
    <header className="collection-cover">
      <div aria-hidden="true" className="cover-painting" style={{ backgroundImage: 'url(/images/' + image + '.webp)' }}/>
      {parent && <div className="cover-parent">{parent}</div>}
      <h1>{title}</h1>
      <div className="cover-meta">{children}</div>
    </header>
  )
}
