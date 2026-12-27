export function attachViewer(dialog) {
  const main = dialog.closest('main')
  if (!main || !dialog.showModal) return
  const controller = new AbortController()
  const options = { signal: controller.signal }
  const viewport = dialog.querySelector('.image-viewport')
  const loading = dialog.querySelector('.image-loading')
  const error = dialog.querySelector('.image-error')
  const caption = dialog.querySelector('.image-caption')
  const count = dialog.querySelector('.image-count')
  const button = action => dialog.querySelector('[data-action="' + action + '"]')
  const reset = button('reset')
  const less = button('out')
  const more = button('in')
  const close = button('close')
  let trigger
  let links = []
  let index = 0
  let scale = 1
  let image

  function updateCaptionFocus() {
    caption.tabIndex = caption.scrollHeight > caption.clientHeight ? 0 : -1
  }
  const captionResize = new ResizeObserver(updateCaptionFocus)
  captionResize.observe(caption)

  function setDisabled(control, disabled) {
    if (disabled && document.activeElement === control) viewport.focus({ preventScroll: true })
    control.disabled = disabled
  }

  function zoom(value) {
    const x = (viewport.scrollLeft + viewport.clientWidth / 2) / viewport.scrollWidth
    const y = (viewport.scrollTop + viewport.clientHeight / 2) / viewport.scrollHeight
    scale = Math.max(1, Math.min(3, value))
    viewport.dataset.zoomed = String(scale > 1)
    viewport.style.setProperty('--scale', scale)
    reset.querySelector('span').textContent = scale * 100 + '%'
    setDisabled(reset, !image?.naturalWidth)
    setDisabled(less, reset.disabled || scale === 1)
    setDisabled(more, reset.disabled || scale === 3)
    viewport.scrollLeft = viewport.scrollWidth * x - viewport.clientWidth / 2
    viewport.scrollTop = viewport.scrollHeight * y - viewport.clientHeight / 2
  }

  function show(position) {
    index = (position + links.length) % links.length
    const link = links[index]
    const number = n => String(n).padStart(2, '0')
    count.textContent = number(index + 1) + ' / ' + number(links.length)
    caption.textContent = link.querySelector('img')?.alt || ''
    caption.scrollTop = 0
    updateCaptionFocus()
    loading.hidden = false
    if (error.contains(document.activeElement)) viewport.focus({ preventScroll: true })
    error.hidden = true
    image?.remove()
    const next = new Image()
    image = next
    next.alt = caption.textContent
    next.draggable = false
    zoom(1)
    next.onload = () => {
      if (image !== next) return
      loading.hidden = true
      viewport.style.setProperty('--ratio', next.naturalWidth / next.naturalHeight)
      viewport.append(next)
      zoom(1)
    }
    next.onerror = () => {
      if (image !== next) return
      loading.hidden = true
      error.hidden = false
    }
    next.src = link.href
  }

  main.addEventListener('click', event => {
    const link = event.target.closest('a.zoom-link')
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    trigger = link
    const unique = new Map()
    for (const anchor of main.querySelectorAll('a.zoom-link')) unique.set(anchor.href, anchor)
    links = [...unique.values()]
    count.hidden = button('prev').hidden = button('next').hidden = links.length < 2
    dialog.showModal()
    close.focus({ preventScroll: true })
    show(links.indexOf(unique.get(link.href)))
  }, options)

  dialog.addEventListener('close', () => {
    image?.remove()
    image = undefined
    trigger?.focus({ preventScroll: true })
  }, options)
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close()
  }, options)
  close.addEventListener('click', () => dialog.close(), options)
  less.addEventListener('click', () => zoom(scale - .5), options)
  more.addEventListener('click', () => zoom(scale + .5), options)
  reset.addEventListener('click', () => zoom(1), options)
  button('prev').addEventListener('click', () => show(index - 1), options)
  button('next').addEventListener('click', () => show(index + 1), options)
  button('retry').addEventListener('click', () => show(index), options)

  dialog.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return
    const { key } = event
    if (event.target === caption && caption.tabIndex === 0 && (key === 'ArrowUp' || key === 'ArrowDown')) return
    if (scale > 1 && key.startsWith('Arrow')) {
      const horizontal = key === 'ArrowRight' || key === 'ArrowLeft'
      const direction = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1
      if (horizontal) viewport.scrollLeft += direction * viewport.clientWidth / 5
      else viewport.scrollTop += direction * viewport.clientHeight / 5
    } else if (links.length > 1 && (key === 'ArrowRight' || key === 'ArrowLeft')) {
      show(index + (key === 'ArrowRight' ? 1 : -1))
    } else if (!reset.disabled && ['0', '+', '=', '-'].includes(key)) {
      zoom(key === '0' ? 1 : scale + (key === '-' ? -.5 : .5))
    } else return
    event.preventDefault()
  }, options)

  let start
  viewport.addEventListener('pointerdown', event => {
    start = undefined
    if (!event.isPrimary || event.button !== 0 || event.target !== image) return
    if (scale > 1 && event.pointerType !== 'mouse') return
    start = { x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop }
    viewport.setPointerCapture(event.pointerId)
  }, options)
  viewport.addEventListener('pointermove', event => {
    if (!start || scale === 1) return
    viewport.scrollLeft = start.left + start.x - event.clientX
    viewport.scrollTop = start.top + start.y - event.clientY
  }, options)
  viewport.addEventListener('pointerup', event => {
    if (!start) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    start = undefined
    if (scale === 1 && links.length > 1 && Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) {
      show(index + (dx < 0 ? 1 : -1))
    }
  }, options)
  viewport.addEventListener('lostpointercapture', () => { start = undefined }, options)

  return () => {
    controller.abort()
    captionResize.disconnect()
    image = undefined
    dialog.close()
  }
}
