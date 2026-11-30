'use client'

import { useRef } from 'react'
import { useServerInsertedHTML } from 'next/navigation'
import { MissingPage, MissingPageStyles } from './MissingPage'

export function NoScriptRecovery({ en = false }: { en?: boolean }) {
  const flush = useRef(0)
  useServerInsertedHTML(() => {
    // Next inserts the first callback into <head> and flushes again in <body>.
    // A dynamic notFound() discards the layout body but retains these insertions.
    switch (flush.current++) {
      case 0:
        return <noscript><MissingPageStyles /></noscript>
      case 1:
        return <noscript><div className="missing-fallback" hidden><MissingPage en={en} /></div></noscript>
      default:
        return null
    }
  })
  return null
}
