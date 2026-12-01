'use client'

import { useRef, useState, type ReactNode } from 'react'

export function ImageZoom({ src, alt, en = false, children }: { src: string; alt: string; en?: boolean; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLAnchorElement>(null)
  const [scale, setScale] = useState(1)
  const [opened, setOpened] = useState(false)
  return <>
    <a ref={trigger} className="zoom-link" href={src} aria-label={en ? 'Enlarge: ' + alt : '放大查看：' + alt}
      onClick={event => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); setOpened(true); setScale(1); dialog.current?.showModal() }}>
      {children}<span className="zoom-hint" aria-hidden="true">{en ? 'Enlarge' : '放大'}</span>
    </a>
    <dialog ref={dialog} className="image-dialog" aria-label={en ? 'Image viewer' : '图片查看器'} onClose={()=>{setOpened(false);trigger.current?.focus()}}
      onClick={event=>{if(event.target===event.currentTarget) dialog.current?.close()}}>
      <div className="image-toolbar">
        <button type="button" aria-label={en ? 'Zoom out' : '缩小'} disabled={scale===1} onClick={()=>setScale(Math.max(1,scale-.5))}>−</button>
        <span aria-live="polite">{scale*100}%</span>
        <button type="button" aria-label={en ? 'Zoom in' : '放大'} disabled={scale===3} onClick={()=>setScale(Math.min(3,scale+.5))}>+</button>
        <button type="button" className="image-close" onClick={()=>dialog.current?.close()}>{en ? 'Close' : '关闭'}</button>
      </div>
      <div className="image-viewport" tabIndex={0} role="region" aria-label={en ? 'Image, scroll to explore' : '图片，可滚动查看'}>
        {/* Original media is intentionally loaded for full resolution viewing. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {opened && <img src={src} alt={alt} style={{width:scale*100+'%',maxWidth:'none'}}/>}
      </div>
      {alt && <p className="image-caption">{alt}</p>}
    </dialog>
  </>
}
