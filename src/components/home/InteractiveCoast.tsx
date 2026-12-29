'use client'

import { useEffect, useId, useRef } from 'react'
import { mountCoast } from './coast.js'
import { initialHeading } from './sailboat-model.js'
import './sailboat.css'

const initialDegrees = initialHeading + '°'

export function InteractiveCoast({ en }: { en: boolean }) {
  const instructions = useId()
  const view = useRef<HTMLDivElement>(null)
  useEffect(() => mountCoast(view.current?.closest('.hero')), [en])

  return <>
    <div className="coast-view" ref={view}>
      <div className="coast-picture"/>
      <canvas className="coast-scene" aria-hidden="true"/>
    </div>
    <div className="on-water">
      <canvas className="sailboat" width={180} height={204}
        role="slider" tabIndex={0} aria-valuemin={0} aria-valuemax={360}
        aria-valuenow={initialHeading} aria-valuetext={initialDegrees}
        aria-label={en ? 'Sailboat heading' : '帆船朝向'}
        aria-describedby={instructions}/>
      <span className="sailboat-hint" aria-hidden="true">
        <span>↔ {en ? 'Drag to turn' : '左右拖动转向'}</span>
        <b>← <span className="sailboat-degrees">{initialDegrees}</span> →</b>
        <small>{en ? 'Enter resets' : '回车复位'}</small>
      </span>
      <p id={instructions} hidden>{en ? 'Drag or use arrow keys to turn. Enter resets.' : '左右拖动或使用方向键转向，回车复位。'}</p>
    </div>
    <button className="coast-motion" type="button" hidden
      data-pause={en ? 'Pause scene animation' : '暂停场景动画'}
      data-play={en ? 'Play scene animation' : '播放场景动画'}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
        <path className="pause" d="M6 5h4v14H6zm8 0h4v14h-4z"/>
        <path className="play" d="M7 4.5 19 12 7 19.5z"/>
      </svg>
    </button>
  </>
}
