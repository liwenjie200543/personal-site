'use client'

import { useCallback, type ReactNode } from 'react'

type Props = {
  as: 'div' | 'pre'
  children: ReactNode
  className?: string
  label: string
}

export function ReadingScrollRegion({ as: Element, children, className, label }: Props) {
  const measure = useCallback((region: HTMLElement | null) => {
    if (!region) return
    // Server-rendered regions remain keyboard accessible when JavaScript is disabled.
    const update = () => {
      region.tabIndex = region.scrollWidth > region.clientWidth ? 0 : -1
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(region)
    if (region.firstElementChild) observer.observe(region.firstElementChild)
    return () => observer.disconnect()
  }, [])

  return (
    <Element aria-label={label} className={className} ref={measure} role="group" tabIndex={0}>
      {children}
    </Element>
  )
}
