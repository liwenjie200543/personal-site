'use client'

import { useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, ImageOff, Minus, Plus, X } from 'lucide-react'
import { attachViewer } from './image-viewer.js'
import './image-viewer.css'

export function ImageViewer({ en }: { en: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (dialog.current) return attachViewer(dialog.current)
  }, [en])

  return <dialog className="image-dialog" ref={dialog} aria-label={en ? 'Image viewer' : '图片查看器'}>
    <div className="image-toolbar">
      <span className="image-count" aria-live="polite"/>
      <div className="image-zoom">
        <button type="button" data-action="out" aria-label={en ? 'Zoom out' : '缩小'} aria-keyshortcuts="-">
          <Minus aria-hidden="true"/>
        </button>
        <button type="button" data-action="reset" aria-keyshortcuts="0"
          title={en ? 'Reset zoom (0)' : '重置缩放 (0)'}>
          <span aria-live="polite">100%</span><span className="sr-only">{en ? 'Reset zoom' : '重置缩放'}</span>
        </button>
        <button type="button" data-action="in" aria-label={en ? 'Zoom in' : '放大'} aria-keyshortcuts="Plus">
          <Plus aria-hidden="true"/>
        </button>
      </div>
      <button type="button" data-action="close" aria-label={en ? 'Close' : '关闭'} aria-keyshortcuts="Escape">
        <X aria-hidden="true"/>
      </button>
    </div>
    <div className="image-viewport" tabIndex={0} role="region" aria-label={en ? 'Image, scroll to explore' : '图片，可滚动查看'}>
      <span className="image-loading" role="status">{en ? 'Loading image…' : '正在加载图片…'}</span>
      <div className="image-error" hidden>
        <ImageOff aria-hidden="true"/>
        <p role="status">{en ? 'Could not load the image.' : '图片暂时无法加载。'}</p>
        <button type="button" data-action="retry">{en ? 'Retry' : '重试'}</button>
      </div>
    </div>
    <div className="image-footer">
      <button type="button" data-action="prev" aria-label={en ? 'Previous image' : '上一张'} aria-keyshortcuts="ArrowLeft">
        <ArrowLeft aria-hidden="true"/>
      </button>
      <p className="image-caption" aria-live="polite"/>
      <button type="button" data-action="next" aria-label={en ? 'Next image' : '下一张'} aria-keyshortcuts="ArrowRight">
        <ArrowRight aria-hidden="true"/>
      </button>
    </div>
  </dialog>
}
