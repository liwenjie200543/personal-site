'use client'

import { useEffect, useId, useRef } from 'react'
import { mountSailboat } from './sailboat-model.js'
import './sailboat.css'

export function Sailboat({ en }: { en: boolean }) {
  const instructions = useId()
  const boat = useRef<HTMLCanvasElement>(null)
  useEffect(() => mountSailboat(boat.current), [])

  const hint = en ? 'Drag to turn' : '左右拖动转向'
  return <div className="on-water">
    <canvas ref={boat} className="sailboat" width={180} height={204}
      role="slider" tabIndex={0} aria-valuemin={0} aria-valuemax={360}
      aria-valuenow={24} aria-valuetext="24°"
      aria-label={en ? 'Sailboat heading' : '帆船朝向'}
      aria-describedby={instructions}/>
    <span aria-hidden="true">↔ {hint}</span>
    <p id={instructions} hidden>{en ? 'Drag or use arrow keys to turn. Enter resets.' : '左右拖动或使用方向键转向，回车复位。'}</p>
  </div>
}
