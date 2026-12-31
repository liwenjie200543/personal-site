'use client'

import { useDocumentForm, useTranslation } from '@payloadcms/ui'
import { useLayoutEffect, useRef } from 'react'

export function PostMenuAccessibility() {
  const { formRef } = useDocumentForm()
  const { t } = useTranslation()
  const label = t('general:moreOptions')
  const marker = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const popup = marker.current?.closest('.popup__content, .popup__hidden-content')
    const trigger = formRef.current?.querySelector('.doc-controls__popup')
    if (!popup || !trigger) return

    let namedButton: HTMLButtonElement | undefined
    let trackedButton: HTMLButtonElement | undefined
    const sync = () => {
      const button = trigger.querySelector<HTMLButtonElement>('button.popup-button')
      if (!button) return

      const hasName = button.matches('[aria-label], [aria-labelledby], [title]') ||
        button.textContent?.trim() || button.labels?.length
      if (!hasName) {
        button.setAttribute('aria-label', label)
        namedButton = button
      }
      if (button === trackedButton || !button.hasAttribute('aria-expanded')) {
        const expanded = String(popup.classList.contains('popup__content'))
        if (button.getAttribute('aria-expanded') !== expanded) button.setAttribute('aria-expanded', expanded)
        trackedButton = button
      }
    }

    sync()
    const observer = new MutationObserver(sync)
    observer.observe(popup, { attributeFilter: ['class'] })
    observer.observe(trigger, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      if (namedButton?.getAttribute('aria-label') === label) namedButton.removeAttribute('aria-label')
      trackedButton?.removeAttribute('aria-expanded')
    }
  }, [formRef, label])

  return <span ref={marker} hidden />
}
