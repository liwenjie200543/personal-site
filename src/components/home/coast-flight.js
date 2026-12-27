// Camera space: x right, y up, z toward the viewer. The local +z axis
// points from tail to beak. One projection buffer serves the whole flock.
const { sin, cos, atan2, hypot, PI } = Math
const focal = 450
const x = new Float64Array(16)
const y = new Float64Array(16)
const sunlight = {
  white: '#fffdf2', shade: '#bdcbda', feather: '#e2e6e6', tip: '#465876',
  edge: '#506788cb', beak: '#de9140', eye: '#27384a',
}
const moonlight = {
  white: '#7287a9', shade: '#202f4f', feather: '#34496a', tip: '#15233e',
  edge: '#869ac6ae', beak: '#afa592', eye: '#13213d',
}

// The more distant gulls fly wider circuits at a different cadence.
//                     phase, distance, altitude, lateral offset, wingbeat phase
const flock = [
  [-2.32, 2.25, 172,  .062, 4.4],
  [-2.44, 1.62, 155, -.065, 1.6],
  [ -.68, 1.00, 175,    0,  .0],
]

function gull(ctx, time, viewX, viewY, center, span, angle, distance, height, seed, ink) {
  const s = sin(angle), c = cos(angle)
  const radius = span * .395
  const dive = angle * 2 + seed
  const beat = time * (8.7 + .31 * seed) + seed
  const power = Math.max(0, Math.min(1, 1.6 * sin(1.08 * time + seed - .42)))
  const stroke = power * sin(beat)
  const depth = distance * (focal + 206 * (1 - c))
  const across = distance * radius * s + 13 * viewX
  const altitude = distance * (height + 32 * s + 8 * sin(dive)) - 7 * viewY - 1.35 * stroke
  const scale = focal / depth

  // Orient the body along the tangent of its rising, elliptical flight path.
  const yaw = atan2(radius * c, -206 * s)
  const pitch = atan2(32 * c + 16 * cos(dive), hypot(radius * c, 206 * s)) + .035 * stroke
  const bank = -.22 - .14 * c + .10 * sin(dive)
  const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch)
  const cr = cos(bank), sr = sin(bank)
  function point(i, side, up, along) {
    const right = cr * side - sr * up
    const lift = sr * side + cr * up
    const forward = cp * along - sp * lift
    const k = focal / (depth + sy * right - cy * forward)
    x[i] = center + k * (across + cy * right + sy * forward)
    y[i] = 262 - k * (altitude + cp * lift + sp * along)
  }
  function start(i) { ctx.beginPath(); ctx.moveTo(x[i], y[i]) }
  function line(i) { ctx.lineTo(x[i], y[i]) }
  function curve(i, j) { ctx.quadraticCurveTo(x[i], y[i], x[j], y[j]) }
  function paint(fill, outline = false) {
    ctx.fillStyle = fill
    ctx.fill()
    if (outline) ctx.stroke()
  }
  ctx.lineWidth = Math.max(.52, .76 * scale)
  ctx.strokeStyle = ink.edge

  // The carpal joint leads each stroke. The outer primaries lag behind,
  // sweeping aft as the wing folds on recovery and opening on the downbeat.
  const inner = .32 + .41 * stroke + .035 * sin(2 * time + seed)
  const outer = -.20 + .64 * power * sin(beat - .72)
  const fold = power * (.5 + .5 * cos(beat))
  const wrist = 2 + 20 * cos(inner), rise = 1 + 20 * sin(inner)
  const reach = (25 - 4 * fold) * cos(outer), lift = 25 * sin(outer)
  function wing(side) {
    point(0, side * 1.5, 1, 4)
    point(1, side * wrist * .53, rise * .48 - 2, 4)
    point(2, side * wrist, rise, 7)
    point(3, side * (wrist + reach * .58), rise + lift * .44 + 2, 5 - 5 * fold)
    point(4, side * (wrist + reach), rise + lift - 2, -10 - 7 * fold)
    point(5, side * (wrist + reach * .78), rise + lift * .82, -9 - 7 * fold)
    point(6, side * (wrist + reach * .52), rise + lift * .6, -10 - 6 * fold)
    point(7, side * wrist, rise - 1, -5)
    point(8, side * wrist * .53, rise * .48 - 2, -10)
    point(9, side, 0, -6)
    point(10, side * (wrist + reach * .5), rise + lift * .42, -3 - 3 * fold)
    point(11, side * (wrist + reach * .74), rise + lift * .66, -2 - 5 * fold)
    start(0); curve(1, 2); curve(3, 4); line(5); line(6); curve(7, 8); line(9)
    paint(ink.feather, true)
    start(0); curve(1, 2); curve(3, 4); line(10); line(7)
    paint(ink.white)
    start(7); line(10); line(6); curve(7, 8); line(9)
    paint(ink.shade)
    start(11); line(4); line(5); line(6); line(10)
    paint(ink.tip)
  }

  const near = sy > 0 ? -1 : 1
  wing(-near)
  // Fan tail, rounded breast, crown, bill and eye.
  point(0, 0, 0, -4)
  point(1, -5, .8, -15)
  point(2, 0, 1, -17)
  point(3, 5, .8, -15)
  start(0); line(1); curve(2, 3); paint(ink.feather, true)
  point(0, 0, 0, -9)
  point(1, 0, 0, 8)
  point(2, 0, 1, 9.5)
  point(3, -1.4, 1.2, 11)
  point(4, 0, .5, 16)
  point(5, 1.4, .2, 11)
  point(6, near * 1.1, .85, 10.4)
  const axis = atan2(y[1] - y[0], x[1] - x[0])
  const length = hypot(y[1] - y[0], x[1] - x[0]) / 2 + 2 * scale
  const midX = (x[0] + x[1]) / 2, midY = (y[0] + y[1]) / 2
  ctx.beginPath()
  ctx.ellipse(midX, midY, length, 3.7 * scale, axis, 0, 2 * PI)
  paint(ink.shade, true)
  ctx.beginPath()
  ctx.ellipse(midX, midY - .8 * scale, length, 2.8 * scale, axis, 0, 2 * PI)
  paint(ink.white)
  ctx.beginPath()
  ctx.arc(x[2], y[2], 3 * scale, 0, 2 * PI)
  paint(ink.white)
  start(3); line(4); line(5); paint(ink.beak)
  if (cy > -.35 && Math.abs(sy) > .22) {
    ctx.beginPath()
    ctx.arc(x[6], y[6], .74 * scale, 0, 2 * PI)
    paint(ink.eye)
  }
  wing(near)
}

/** Draw one frame in the coast artwork's 1210 × 457 coordinates. */
export function drawGulls(ctx, { time, night, viewX, viewY, left, width }) {
  const pass = (time + 2) % 30
  if (night && pass >= 10) return
  const narrow = width < 900
  const span = narrow ? Math.min(620, width * .85) : width * .48
  const center = left + width - .66 * span
  ctx.save()
  ctx.lineJoin = 'round'
  if (night) {
    ctx.globalAlpha *= .75 * Math.min(1, pass / 2, (10 - pass) / 2)
    gull(ctx, time, viewX, viewY, center, span, .29 * pass - 1.86, 2, 174, 4, moonlight)
  } else {
    // Stay below the mobile hero's top fade, clear of the text above it.
    if (narrow) ctx.translate(0, 24)
    const alpha = ctx.globalAlpha
    for (let i = 0; i < flock.length; i++) {
      const [phase, distance, height, lane, seed] = flock[i]
      const angle = .26 * time + phase + .11 * sin(.37 * time + seed)
      ctx.globalAlpha = alpha * (1 - .11 * (distance - 1))
      gull(ctx, time, viewX, viewY, center + lane * span, span, angle, distance, height, seed, sunlight)
    }
  }
  ctx.restore()
}
