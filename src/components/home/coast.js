import { mountSailboat } from './sailboat-model.js'
import { createOcean } from './coast-water.js'
import { drawLandscape, prepareSky } from './coast-paint.js'

// The dynamic site and exported HTML use the same renderer and clock.
export function mountCoast(hero) {
  const canvas = hero?.querySelector('.coast-scene')
  const ctx = canvas?.getContext('2d')
  if (!ctx) return
  const picture = hero.querySelector('.coast-picture')
  const toggle = hero.querySelector('.coast-motion')
  const listeners = new AbortController()
  const { signal } = listeners
  const boat = mountSailboat(hero.querySelector('.sailboat'), signal)
  const pauseKey = 'coast-paused'
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const scheme = matchMedia('(prefers-color-scheme: dark)')
  const scene = {
    time: 0, viewX: 0, viewY: 0, night: false, left: 0, width: 1210,
    touch: { x: 0, z: 0, time: -10 },
  }
  let frame = 0, last = 0, visible = false
  let manuallyPaused = false, playing = false
  let source, sky, ocean, targetX = 0, targetY = 0

  function paint() {
    if (sky && !ctx.isContextLost?.()) {
      if (playing && ocean === undefined) ocean = createOcean(signal, refresh)
      drawLandscape(ctx, scene, source, sky, ocean)
      canvas.dataset.ready = 'true'
    }
    boat?.paint(scene)
  }

  function tick(now) {
    const elapsed = now - last
    if (elapsed >= 1000 / 30 - 1) {
      last = now
      const dt = Math.min(elapsed, 100) / 1000
      scene.time += dt
      const follow = 1 - Math.exp(-dt * 4)
      scene.viewX += (targetX + .32 * Math.sin(scene.time * .42) - scene.viewX) * follow
      scene.viewY += (targetY + .12 * Math.sin(scene.time * .65) - scene.viewY) * follow
      paint()
    }
    frame = requestAnimationFrame(tick)
  }

  function refresh() {
    cancelAnimationFrame(frame)
    if (!visible || document.hidden) return
    paint()
    if (playing) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }

  function play(enabled = !manuallyPaused && !motion.matches) {
    playing = enabled
    toggle.dataset.playing = String(playing)
    const description = playing ? toggle.dataset.pause : toggle.dataset.play
    toggle.setAttribute('aria-label', description)
    toggle.title = description
    toggle.hidden = false
    refresh()
  }

  function restoreMotion(event) {
    try {
      if (event && event.storageArea !== localStorage) return
      manuallyPaused = localStorage.getItem(pauseKey) === '1'
    } catch {}
    play()
  }

  function theme() {
    scene.night = getComputedStyle(document.documentElement).colorScheme === 'dark'
    const url = new URL('/images/coast-' + (scene.night ? 'night' : 'day') + '.webp', location.href)
    if (source?.src === url.href) return
    sky = null
    delete canvas.dataset.ready
    ctx.clearRect(0, 0, 1210, 457)
    const image = new Image()
    image.onload = () => {
      if (source !== image || signal.aborted) return
      sky = prepareSky(image, scene.night)
      refresh()
    }
    source = image
    image.src = url.href
    refresh()
  }

  function resize() {
    // Measure the CSS crop, including the bottom-aligned mobile composition.
    const art = picture.getBoundingClientRect()
    const bounds = canvas.getBoundingClientRect()
    if (!bounds.width || !art.height) return
    const dpr = Math.min(1.6, devicePixelRatio, 1920 / bounds.width)
    canvas.width = Math.round(bounds.width * dpr)
    canvas.height = Math.round(bounds.height * dpr)
    const sx = canvas.width / bounds.width, sy = canvas.height / bounds.height
    scene.width = 1210 * bounds.width / art.width
    scene.left = 1210 - scene.width
    ctx.setTransform(sx * art.width / 1210, 0, 0, sy * art.height / 457,
      (art.left - bounds.left) * sx, (art.top - bounds.top) * sy)
    boat?.resize()
    refresh()
  }

  function steer(event) {
    if (!playing || event.target.closest('a, button, .sailboat')) return
    const rect = canvas.getBoundingClientRect()
    const u = (event.clientX - rect.left) / rect.width
    const v = (event.clientY - rect.top) / rect.height
    if (v < 0 || v > 1) return
    targetX = u * 2 - 1
    targetY = v * 2 - 1
    if (event.type !== 'pointerdown') return
    const art = picture.getBoundingClientRect()
    const y = (event.clientY - art.top) / art.height * 457
    if (y > 319) {
      const z = 1320 / (y - 314)
      scene.touch = {
        x: (scene.left + u * scene.width - 605) * z / 660 + scene.viewX * .72,
        z: scene.viewY * .38 - z,
        time: scene.time,
      }
    }
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    refresh()
  })
  const size = new ResizeObserver(resize)
  const mode = new MutationObserver(theme)
  observer.observe(hero)
  canvas.addEventListener('contextrestored', resize, { signal })
  hero.querySelector('.sailboat').addEventListener('contextrestored', resize, { signal })
  size.observe(canvas)
  size.observe(picture)
  mode.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  hero.addEventListener('pointermove', steer, { signal, passive: true })
  hero.addEventListener('pointerdown', steer, { signal, passive: true })
  hero.addEventListener('pointerleave', () => { targetX = targetY = 0 }, { signal })
  toggle.addEventListener('click', () => {
    manuallyPaused = playing
    play(!manuallyPaused)
    try {
      if (manuallyPaused) localStorage.setItem(pauseKey, '1')
      else localStorage.removeItem(pauseKey)
    } catch {}
  }, { signal })
  motion.addEventListener('change', () => play(), { signal })
  window.addEventListener('storage', event => {
    if (event.key === pauseKey || (event.key === null && manuallyPaused)) restoreMotion(event)
  }, { signal })
  window.addEventListener('pageshow', event => {
    if (event.persisted) restoreMotion()
  }, { signal })
  scheme.addEventListener('change', theme, { signal })
  document.addEventListener('visibilitychange', refresh, { signal })
  resize()
  theme()
  restoreMotion()

  return () => {
    listeners.abort()
    observer.disconnect()
    mode.disconnect()
    size.disconnect()
    cancelAnimationFrame(frame)
    ocean?.dispose()
    toggle.hidden = true
    delete canvas.dataset.ready
  }
}
