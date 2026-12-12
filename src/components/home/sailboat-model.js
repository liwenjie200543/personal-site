// A small perspective renderer, shared with the static site. Coordinates are
// bow (+x), mast (+y), starboard (+z). The waterline sits at y = 0.
const { sin, cos, PI } = Math
const rad = PI / 180
const water = 151

function draw(ctx, reflection, heading, time, night) {
  const yaw = heading * rad
  const roll = .045 * sin(1.8 * time)
  const pitch = .022 * sin(1.4 * time)
  const lift = 1.6 * sin(1.55 * time)
  const faces = []

  // Rotate the model, then look down slightly from a fixed camera.
  function project([x, y, z]) {
    const h = y * cos(roll) - z * sin(roll)
    const across = z * cos(roll) + y * sin(roll)
    const along = x * cos(pitch) - h * sin(pitch)
    const up = h * cos(pitch) + x * sin(pitch) + lift
    const depth = across * cos(yaw) - along * sin(yaw)
    const distance = depth * .992 + up * .126
    const k = 470 / (470 - distance)
    return [90 + (along * cos(yaw) + across * sin(yaw)) * k, water - (up * .992 - depth * .126) * k, distance]
  }

  // Depth sort individual cloth panels and hull stations. A small matching
  // stroke seals subpixel gaps between adjacent polygons on high DPI screens.
  function face(color, points, width = .48, bias = 0) {
    const vertices = points.map(project)
    const depth = vertices.reduce((total, p) => total + p[2], 0) / vertices.length
    faces.push({ color, vertices, depth: depth + bias, width })
  }
  const rope = (a, b, color, width) => face(color, [a, b], width)
  const wood = night ? '#724734' : '#a85a2a'
  const rim = night ? '#e5a866' : '#ffb95c'
  const ivory = night ? '#a9bad4' : '#ffefd3'
  const blue = night ? '#091a35' : '#154668'
  const line = night ? '#b3c7df' : '#644333'
  const orange = night ? '#e46133' : '#e95124'

  // Transverse sections: along the keel, half-beam, gunwale height.
  const stations = [[-58, 12, 17], [-43, 19, 15], [-16, 23, 14], [9, 22, 14], [32, 16, 15], [49, 9, 17], [66, 0, 21]]
  const bands = [[0, .66, .78], [.19, .8, .86], [.69, .96, .96], [.81, .99, .98], [.91, 1, .99], [1, 1, 1]]
  function point([x, z, y], side, i) {
    const [height, beam, length] = bands[i]
    return [x * length, y * height, z * beam * side]
  }
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i]
    face(wood, [point(a, 1, 5), point(b, 1, 5), point(b, -1, 5), point(a, -1, 5)])
    for (const side of [-1, 1]) {
      const light = cos(yaw) * side * .55 + sin(yaw) * (i - 3) / 5
      const colors = [orange, light > .2 ? blue : night ? '#102442' : '#092d50', ivory, wood, rim]
      colors.forEach((color, j) => {
        face(color, [point(a, side, j), point(b, side, j), point(b, side, j+1), point(a, side, j+1)])
      })
    }
  }
  for (let i = 1; i < bands.length; i++) {
    const stern = stations[0]
    face([orange, blue, ivory, wood, rim][i-1], [
      point(stern, 1, i-1), point(stern, 1, i), point(stern, -1, i), point(stern, -1, i-1),
    ])
  }

  // Cabin, portholes, spars and stays.
  for (const side of [-1, 1]) {
    const z = 12 * side
    // Keep glazing in the same depth slice as the section behind it.
    const wall = [-27, -16, -6, 4]
    for (let j = 0; j < 3; j++) {
      const a = wall[j], b = wall[j + 1], x = a + 1.5
      face(ivory, [[j ? a : -32,14,z],[j === 2 ? 10 : b,14,z],[b,24,z],[a,24,z]])
      if (cos(yaw) * side > 0) {
        face(night ? '#ffd587' : blue, [[x,17,z],[x+7,17,z],[x+7,22,z],[x,22,z]], .6, 2)
      }
    }
  }
  face(wood, [[-32,14,-12],[-27,24,-12],[-27,24,12],[-32,14,12]])
  face(ivory, [[10,14,-12],[4,24,-12],[4,24,12],[10,14,12]])
  face(rim, [[-29,25,-13],[6,25,-13],[6,25,13],[-29,25,13]])
  const mast = [4, 137, 0]
  rope([4, 14, 0], mast, wood, 2.6)
  rope([5, 24, 0], mast, rim, .85)
  for (let j = 0; j < 10; j++) {
    const aft = t => [-57 + 6.1 * t, 17 + 10.5 * t, 0]
    const fore = t => [65 - 6.1 * t, 21 + 9.9 * t, 0]
    rope(aft(j), aft(j + 1), line, .75)
    rope(fore(j), fore(j + 1), line, .8)
  }
  rope([4,30,0], [-53,30,10], wood, 2.5)

  // Two triangular patches with camber, tension at the corners, and a
  // moving leech. Light changes with the local slope of each cloth strip.
  function sail(main) {
    const cols = 8, rows = 9
    const wind = sin(2.2 * time) * 1.6
    function vertex(i, j) {
      const u = i / cols, v = j / rows
      const curve = sin(PI * u)
      const run = main ? 1 - 54 * u : 11 + 47 * u
      const rise = main ? 32 + 97 * v : 29 + 86 * v
      const fullness = (main ? 10 : 6) * u + (10 + wind) * curve
      return [
        run * (1 - v) + (main ? 2 : 6) * v,
        rise - (1 - v) * curve * 3,
        fullness * (1 - v) * (1 + .32 * sin(PI * v)),
      ]
    }
    for (let i = 0; i < cols; i++) {
      const slope = cos((i + .5) / cols * PI)
      const light = (.5 + .5 * cos(yaw + (main ? -1 : 1) * slope)) * (main ? 1 : .88)
      for (let j = 0; j < rows; j++) {
        const l = light * 17 + j * .65
        let color = night ? 'hsl(215 45% ' + (55 + l * 1.6) + '%)' :
          'hsl(' + (33 + l * .5) + ' 90% ' + (76 + l) + '%)'
        if (main && j === 1) color = 'hsl(16 86% ' + ((night ? 34 : 42) + l) + '%)'
        face(color, [vertex(i,j), vertex(i+1,j), vertex(i+1,j+1), vertex(i,j+1)], .8)
      }
    }
  }
  sail(true)
  sail(false)
  face(orange, [mast, [-17, 133 + 2*sin(4*time), 4], [4, 127, 0]])

  const scale = ctx.canvas.width / 180
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.clearRect(0, 0, 180, 204)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  for (const { color, vertices, width } of faces.sort((a,b) => a.depth - b.depth)) {
    ctx.beginPath()
    for (const [x, y] of vertices) ctx.lineTo(x, y)
    if (vertices.length > 2) {
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
    }
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }

  // Reflect thin slices of the model into the water. Read above the surface
  // only, so previously painted ripples never feed back into the reflection.
  reflection.clearRect(0, 0, reflection.canvas.width, reflection.canvas.height)
  reflection.drawImage(ctx.canvas, 0, 0)
  for (let y = 6; y < 51; y += 3) {
    const offset = (1 + y * .1) * sin(y * 1.3 + time * 2.3)
    ctx.globalAlpha = .36 * (1 - y / 51)
    ctx.drawImage(reflection.canvas, 0, (water - 2 * y) * scale, ctx.canvas.width, 5 * scale, offset, water + y, 180, 2.6)
  }
  ctx.globalAlpha = 1
  const length = 20 + Math.abs(cos(yaw)) * 39
  ctx.fillStyle = night ? '#020f28a0' : '#044d6980'
  ctx.beginPath()
  ctx.ellipse(90, water + 2, length, 3.3, -.048 * sin(2 * yaw), 0, PI * 2)
  ctx.fill()
  ctx.fillStyle = night ? '#afdbfba0' : '#fff9dddc'
  for (let i = 0; i < 22; i++) {
    const x = sin(i * 25) * (length + 12) + sin(time + i) * 3
    ctx.fillRect(90 + x, water + 3 + sin(i * 8 + time) * 2 + i % 5, 3 + i % 9, .7 + i % 2 * .7)
  }
}

// Mount only while the hero is present. The static export uses this same entry point.
export function mountSailboat(canvas) {
  const ctx = canvas?.getContext('2d')
  const reflection = document.createElement('canvas').getContext('2d')
  if (!ctx || !reflection) return
  const listeners = new AbortController()
  const { signal } = listeners
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const scheme = matchMedia('(prefers-color-scheme: dark)')
  const initial = 24
  let heading = initial, seconds = 0, frame = 0, last = 0
  let visible = false, night = false, drag = null

  function render() {
    draw(ctx, reflection, heading, seconds, night)
  }

  function animate(now) {
    if (now - last >= 1000 / 30) {
      seconds += Math.min(60, now - last) / 1000
      last = now
      render()
    }
    frame = requestAnimationFrame(animate)
  }

  function refresh() {
    cancelAnimationFrame(frame)
    if (!visible || document.hidden) return
    night = getComputedStyle(document.documentElement).colorScheme === 'dark'
    render()
    if (!motion.matches && !drag) {
      last = performance.now()
      frame = requestAnimationFrame(animate)
    }
  }

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    refresh()
  })
  intersection.observe(canvas)
  const resize = new ResizeObserver(() => {
    const scale = canvas.clientWidth / 180 * Math.min(2, devicePixelRatio)
    canvas.width = reflection.canvas.width = Math.round(180 * scale)
    canvas.height = reflection.canvas.height = Math.round(204 * scale)
    refresh()
  })
  resize.observe(canvas)
  const theme = new MutationObserver(refresh)
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  scheme.addEventListener('change', refresh, { signal })
  motion.addEventListener('change', refresh, { signal })
  document.addEventListener('visibilitychange', refresh, { signal })

  function rotate(value) {
    heading = Math.round(value)
    canvas.setAttribute('aria-valuenow', String(heading))
    canvas.setAttribute('aria-valuetext', heading + '°')
    render()
  }
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return
    canvas.setPointerCapture(event.pointerId)
    drag = { id: event.pointerId, x: event.clientX, angle: heading }
    refresh()
  }, { signal })
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return
    const delta = (event.clientX - drag.x) * 270 / canvas.clientWidth
    rotate(((drag.angle + delta) % 360 + 360) % 360)
  }, { signal })
  canvas.addEventListener('lostpointercapture', event => {
    if (event.pointerId !== drag?.id) return
    drag = null
    refresh()
  }, { signal })
  canvas.addEventListener('keydown', event => {
    const keys = {
      ArrowLeft: heading - 12, ArrowDown: heading - 12,
      ArrowRight: heading + 12, ArrowUp: heading + 12,
      Home: 0, End: 360, Enter: initial,
    }
    if (!Object.hasOwn(keys, event.key)) return
    event.preventDefault()
    rotate(Math.max(0, Math.min(360, keys[event.key])))
  }, { signal })

  canvas.dataset.ready = 'true'
  return () => {
    delete canvas.dataset.ready
    listeners.abort()
    cancelAnimationFrame(frame)
    theme.disconnect()
    intersection.disconnect()
    resize.disconnect()
  }
}
