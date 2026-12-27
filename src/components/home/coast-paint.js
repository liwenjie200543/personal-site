import { drawGulls } from './coast-flight.js'

const { sin, cos, PI } = Math

// Project the two paintings in the same 1210 × 457 space. The distant
// headland, closer rocks and lookout sit at different camera distances.
const headland = 'M686 321L709 316 718 305 745 296 772 290 801 285 820 281 824 259 833 244 841 256 842 279 853 274 880 273 913 259 951 248 999 233 1034 228 1052 230 1082 221 1123 227 1152 222 1195 215 1210 207V342L1032 337 970 330 929 325 819 326 758 324Z'
const rocks = 'M940 325L987 315 1042 282 1158 257 1210 256V396L1155 391 1099 387 1073 384 1048 378 1017 375 991 373 970 370 947 368 925 369 905 367 928 362 936 356 946 356 959 364 968 359 978 361 984 365 1001 357 1018 362 1033 358 1050 359 1060 355 1074 354 1082 342 1017 340 974 337 946 333 965 328Z'
const lookout = 'M913 457L1144 431 1148 415 1143 404 1148 386 1142 382 1142 375 1145 369 1143 352 1156 359 1166 359 1176 352 1174 370 1178 379 1190 388 1198 407 1199 431 1210 430V457Z'

function glow(ctx, x, y, radius, color) {
  const fade = ctx.createRadialGradient(x, y, 0, x, y, radius)
  fade.addColorStop(0, color)
  fade.addColorStop(1, color.slice(0, 7) + '00')
  ctx.fillStyle = fade
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

export function prepareSky(image, night) {
  const sky = document.createElement('canvas')
  sky.width = image.naturalWidth
  sky.height = Math.ceil(sky.width * 315 / 1210)
  const ctx = sky.getContext('2d')
  ctx.scale(sky.width / 1210, sky.width / 1210)
  ctx.drawImage(image, 0, 0, 1210, 457)
  // Clear air behind the travelling flock, where the poster has still birds.
  if (!night) {
    for (const [x, y, radius, color] of [
      [744,92,41,'#8ebfea'], [678,150,28,'#9cc9e8'], [700,171,19,'#a0cae7'],
    ]) {
      const air = ctx.createRadialGradient(x,y,radius * .7,x,y,radius)
      air.addColorStop(0, color)
      air.addColorStop(1, color + '00')
      ctx.fillStyle = air
      ctx.fillRect(x-radius,y-radius,radius*2,radius*2)
    }
  }
  // The original skyline stays on the headland, below the moving cloud bank.
  ctx.globalCompositeOperation = 'destination-in'
  const haze = ctx.createLinearGradient(0, 188, 0, 232)
  haze.addColorStop(0, '#000')
  haze.addColorStop(1, '#0000')
  ctx.fillStyle = haze
  ctx.fillRect(0,0,1210,316)
  return { sky, cape: new Path2D(headland), reef: new Path2D(rocks), ledge: new Path2D(lookout) }
}

function layer(ctx, art, shape, scale, y) {
  ctx.save()
  // Anchor the painting's outside corner so no seam is exposed on pan.
  ctx.translate(1210 * (1 - scale), 457 * (1 - scale) + y)
  ctx.scale(scale, scale)
  ctx.clip(shape)
  ctx.drawImage(art, 0, 0, 1210, 457)
  ctx.restore()
}

function beacon(ctx, { time }) {
  const sweep = .68 * time + .9
  const towards = cos(sweep), side = sin(sweep)
  const x = 832, y = 254
  // Project the expanding cone from the revolving lantern onto the sea mist.
  const depth = 1 / (1 - .47 * towards)
  const range = 300 * side * depth
  const elevation = (51 * towards + 18) * depth
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.atan2(elevation, range))
  const length = Math.hypot(range, elevation)
  const beam = ctx.createLinearGradient(0, 0, length, 0)
  beam.addColorStop(0, '#ffe5a699')
  beam.addColorStop(.38, '#ffecc335')
  beam.addColorStop(1, '#ffecc300')
  ctx.fillStyle = beam
  ctx.beginPath()
  ctx.moveTo(0, -2)
  ctx.lineTo(length, -24 * depth)
  ctx.lineTo(length, 24 * depth)
  ctx.lineTo(0, 2)
  ctx.fill()
  ctx.restore()
  const flare = Math.max(0, towards) ** 18
  glow(ctx,x,y,22 + 43 * flare,'#ffb35499')
  glow(ctx,x,y,6 + 12 * flare,'#fffadf')
  ctx.fillStyle = '#fff8cd'
  ctx.fillRect(x-2,y-1.5,4,3)
}

// Surface streaks are projected at different depths. Nearer whitecaps
// travel faster and separate into short pieces as they break.
function whitecaps(ctx, { time, night, viewX }) {
  ctx.save()
  ctx.lineCap = 'round'
  for (let i = 1; i <= 116; i++) {
    const phase = (time * .32 + i * .717) % 1
    const depth = .18 + .78 * (.5 + .5 * sin(i * 15.1))
    const x = 722 + 402 * sin(i * 37.4) - (phase * 24 + viewX * 9) * depth
    const y = 314 + (117 + 25 * phase) * depth
    const length = (7 + 17 * (1 + sin(i * 11.3))) * depth
    ctx.globalAlpha = sin(phase * PI) ** 3 * (night ? .32 : .62)
    ctx.lineWidth = .32 + depth * .88
    ctx.strokeStyle = night ? '#9cc8f8' : '#fffdf1'
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let k = 1; k <= 6; k++) {
      const u = k / 6
      ctx.lineTo(x + u * length, y + (sin(4*u + i + 2*time) + .35 * sin(19*u+i)) * depth)
    }
    ctx.stroke()
  }
  // The path of sunlight or moonlight narrows towards the horizon.
  for (let i = 0; i < 225; i++) {
    const d = (i * .618 % 1) ** 1.65
    const angle = time * (2.3 + (i % 7) * .21) + i * 2.6
    const x = 732 + sin(i*41) * (38 + d*75) + 8 * d * sin(angle*.4) - viewX * d * 9
    const y = 315 + 132*d + sin(angle) * d * 2
    const intensity = (.5 + .5 * sin(angle)) ** 3
    ctx.globalAlpha = intensity * (1 - d * .58)
    ctx.fillStyle = night ? '#d3e8ff' : '#ffefbb'
    ctx.beginPath()
    ctx.ellipse(x,y,(1.4 + d*7) * intensity,.45 + .65*d,.06 * sin(angle),0,2*PI)
    ctx.fill()
    if (i % 13 === 0 && intensity > .6) {
      ctx.fillStyle = '#fffbf2'
      ctx.fillRect(x+2,y-2,.85,5)
    }
  }
  ctx.restore()
}

// Project concentric rings on the water, so a tap sends a ripple into
// the distance as well as towards the viewer. This also works without GL.
function splash(ctx, { touch, time, viewX, viewY, night }) {
  const age = time - touch.time
  if (age > 2.1) return
  const depth = .38 * viewY - touch.z
  ctx.save()
  ctx.lineWidth = 1
  ctx.strokeStyle = night ? '#d4ebff' : '#fff8d6'
  for (let i = 0; i < 3; i++) {
    const radius = 2.5 * age - .52 * i
    if (radius <= 0) continue
    ctx.beginPath()
    for (let j = 0; j <= 64; j++) {
      const angle = j * PI / 32
      const k = 660 / (depth - radius * sin(angle))
      const x = 605 + k * (touch.x - viewX * .72 + radius * cos(angle))
      const y = 314 + k * (2 + .014 * sin(17*angle + i))
      ctx.lineTo(x, y)
    }
    ctx.globalAlpha = .87 * (1 - age / 2.1) ** 2
    ctx.stroke()
  }
  ctx.restore()
}

// Fold each leaf along its spine, then rotate both halves in the breeze.
function breeze(ctx, { time, night, viewX, viewY }) {
  ctx.save()
  ctx.translate(1210 - viewX * 15, -viewY * 9)
  const wind = 5 * sin(time * 1.35) + 2 * sin(time * 2.5)
  ctx.strokeStyle = night ? '#101b30' : '#737036'
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(22, 41)
  ctx.bezierCurveTo(-35, 50, -65, 100 + wind, -156, 94 + wind)
  ctx.stroke()
  for (let i = 0; i < 17; i++) {
    const f = i / 17, t = time * 2 + i * 7.3
    const angle = i % 2 ? -.75 + .4 * cos(i) : .78 + .46 * sin(i)
    ctx.save()
    ctx.translate(-150*f, 47 + 49 * sin(f * 1.6) + f * wind)
    ctx.rotate(angle + .17 * sin(t))
    const length = 18 + 5 * cos(i * 3.4)
    const width = (5 + 3 * sin(i)) * (.76 + .24 * cos(t))
    for (const side of [-1, 1]) {
      ctx.fillStyle = night ? (side > 0 ? '#162d40' : '#26425a') :
        side > 0 ? (i%3 ? '#668739' : '#88a342') : (i%3 ? '#a1b641' : '#c7cb5a')
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(-length * .32, side * width * 1.8, -length, 2 * sin(t))
      ctx.quadraticCurveTo(-length * .48, -1.7, 0, 0)
      ctx.fill()
    }
    ctx.strokeStyle = night ? '#6f8daa55' : '#fff1a580'
    ctx.lineWidth = .65
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.lineTo(-length * .85,1.6 * sin(t))
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
}

function stars(ctx, { time, viewX }) {
  ctx.save()
  for (let i = 0; i < 78; i++) {
    const x = 736 + sin(i * 19.3) * 295 - viewX * 1.5
    const y = 92 + cos(i * 47.7) * 86
    const l = .5 + .48 * sin(time * 1.9 + i * 34)
    ctx.globalAlpha = l * .76
    ctx.fillStyle = '#e6f3ff'
    ctx.fillRect(x, y, 1, 1)
    if (i%9 === 0) {
      ctx.fillRect(x-1,y,3,.7)
      ctx.fillRect(x,y-1.6,.65,4)
    }
  }
  const pass = (time + 13) % 17
  if (pass < 1.4) {
    const x = 910 - 213 * pass, y = 9 + 76 * pass
    const light = ctx.createLinearGradient(x,y,x+90,y-32)
    light.addColorStop(0,'#fff')
    light.addColorStop(1,'#afddff00')
    ctx.strokeStyle = light
    ctx.globalAlpha = sin(PI * pass / 1.4)
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x+90,y-32)
    ctx.stroke()
    glow(ctx,x,y,5,'#e8faff')
  }
  ctx.restore()
}

export function drawLandscape(ctx, scene, image, layers, ocean) {
  const { viewX, viewY, time, night } = scene
  const drift = sin(time * .135)
  ctx.drawImage(image, 0, 0, 1210, 457)
  // The sky moves behind the cape. The extra projection margin covers
  // the edges when the camera pans or the mobile window crops the view.
  ctx.drawImage(layers.sky, -34 + 26 * drift - viewX * 5, -4 - viewY * 2, 1278, 319)
  if (night) stars(ctx, scene)
  else glow(ctx, 702 + drift * 50, 64, 192, '#fff4cf30')
  drawGulls(ctx, scene)
  ocean?.render(ctx, scene)
  whitecaps(ctx, scene)
  splash(ctx, scene)
  layer(ctx, image, layers.cape, 1, 0)
  layer(ctx, image, layers.reef, 1.008 + viewX * .016, -viewY * 1.8)
  if (night) beacon(ctx, scene)
  // Lights and white surf under the cliffs.
  for (let i = 0; i < 54; i++) {
    const t = time * 2 + i * 1.7
    const d = i / 54
    const x = 884 + d * 250 - viewX * 5 + 4 * sin(t)
    const y = 367 + d * (34 * d - 5) + 3 * cos(i * 3) + 1.9 * sin(t)
    ctx.fillStyle = night ? '#bbdfff66' : '#fffcf475'
    ctx.beginPath()
    ctx.ellipse(x, y, 4 + 3 * cos(t), .65 + .5 * sin(t), .14 * sin(t), 0, 2*PI)
    ctx.fill()
  }
  layer(ctx, image, layers.ledge, 1.08 + viewX * .065, 3 - 2 * viewY)
  breeze(ctx, scene)
}
