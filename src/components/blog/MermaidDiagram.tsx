'use client'

import { useEffect, useId, useRef, useState } from 'react'

export function MermaidDiagram({ source, en = false }: { source: string; en?: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const id = useId().replace(/[^a-z0-9]/gi, '')
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let disposed = false
    let version = 0
    const render = async () => {
      const current = ++version
      try {
        const { default: mermaid } = await import('mermaid')
        if (disposed || current !== version) return
        const preference = document.documentElement.dataset.theme
        const dark = preference === 'dark' || (!preference && matchMedia('(prefers-color-scheme: dark)').matches)
        mermaid.initialize({ startOnLoad:false, securityLevel:'strict', suppressErrorRendering:true, theme:dark ? 'dark' : 'default', fontFamily:'Manrope, Microsoft YaHei, sans-serif' })
        const { svg } = await mermaid.render('diagram-' + id + '-' + current, source)
        if (!disposed && current === version && host.current) {
          host.current.innerHTML = svg
          host.current.dataset.renderedTheme = dark ? 'dark' : 'light'
          setFailed(false)
        }
      } catch {
        if (!disposed && current === version) { if(host.current) host.current.replaceChildren(); setFailed(true) }
      }
    }
    void render()
    const observer = new MutationObserver(()=>void render())
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
    const system = matchMedia('(prefers-color-scheme: dark)')
    const changed = () => { if(!document.documentElement.dataset.theme) void render() }
    system.addEventListener('change',changed)
    return () => { disposed=true; observer.disconnect(); system.removeEventListener('change',changed) }
  },[id,source])
  return <figure className="mermaid-figure" data-mermaid-source={source}>
    <div ref={host} className="mermaid-canvas" role="img" aria-label={en ? 'Mermaid diagram' : 'Mermaid 图表'}/>
    {failed && <p role="status">{en ? 'Diagram unavailable. The source is below.' : '图表暂时无法显示，可查看下方源码。'}</p>}
    <details className="diagram-source"><summary>{en ? 'Diagram source' : '图表源码'}</summary><pre>{source}</pre></details>
  </figure>
}
