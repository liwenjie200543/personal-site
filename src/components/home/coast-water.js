// The camera looks horizontally along -Z. Rows get farther apart towards
// the horizon so the same mesh covers the whole bay on a small screen.
const vertex = `#version 300 es
precision highp float;
uniform float time;
uniform vec2 eye;
uniform vec2 crop;
uniform float columns;
out vec3 world;
out vec3 normal;
out float height;

void swell(vec2 p, vec2 direction, float k, float amplitude, inout vec3 displacement, inout vec2 slope) {
  float phase = dot(p, direction) * k - sqrt(9.81 * k) * time;
  float c = cos(phase) * amplitude;
  displacement.xz += 0.48 * c * direction;
  displacement.y += sin(phase) * amplitude;
  slope += k * c * direction;
}

void main() {
  // Each triangle strip joins two neighbouring rows. Use a reciprocal
  // distance distribution with extra samples in the middle distance.
  int col = gl_VertexID / 2;
  int row = gl_VertexID % 2 + gl_InstanceID;
  float t = float(row) / 104.0;
  float z = 1320.0 / (0.45 + 173.0 * t * t);
  float x = crop.x + (float(col) / columns * 1.10 - 0.05) * crop.y;
  vec2 p = vec2((x - 605.0) * z / 660.0 + eye.x, eye.y - z);
  vec3 wave = vec3(0);
  vec2 slope = vec2(0);
  swell(p, vec2(.42,.91), 1.45, .049, wave, slope);
  swell(p, vec2(-.77,.64), 2.36, .033, wave, slope);
  swell(p, vec2(.91,.41), 3.8, .018, wave, slope);
  swell(p, vec2(-.20,.98), 6.2, .011, wave, slope);
  world = vec3(p.x, 0., p.y) + wave;
  normal = normalize(vec3(-slope.x, 1., -slope.y));
  height = wave.y;
  float depth = eye.y - world.z;
  vec2 pixel = vec2(605., 0.) + vec2(world.x - eye.x, 2. - world.y) * 660. / depth;
  vec2 clip = vec2((pixel.x - crop.x) / crop.y, 1. - pixel.y / 143.) * 2. - 1.;
  gl_Position = vec4(clip * depth, depth - 10., depth);
}`

const fragment = `#version 300 es
precision highp float;
in vec3 world;
in vec3 normal;
in float height;
uniform sampler2D ripples;
uniform float time;
uniform vec2 eye;
uniform bool night;
uniform vec3 touch;
out vec4 color;

void main() {
  vec3 view = normalize(vec3(eye.x, 2., eye.y) - world);
  float depth = eye.y - world.z;
  float near = clamp(9.2 / depth, 0., 1.);
  float ray = -view.x / view.z;
  vec2 p = world.xz;
  // Two crossing trains of shorter capillary waves break up the reflection.
  vec2 drift = vec2(.003, -.009) * time;
  vec2 a = texture(ripples, p * vec2(.022,.06) + drift).rg - .5;
  vec2 b = texture(ripples, p * vec2(.052,.163) - drift * 1.42).rg - .5;
  float wash = texture(ripples, p * vec2(.002,.006) + drift * .12).r;
  vec2 gradient = (a + .55 * b) * vec2(.19,.12);
  vec2 delta = p - touch.xy;
  float radius = length(delta);
  float pulse = radius - touch.z * 2.5;
  gradient += delta / max(radius,.01) * sin(18. * pulse) * .16
     * exp(-pulse*pulse*2. - touch.z*1.2);
  vec3 n = normalize(normal + vec3(gradient.x, 0., gradient.y));
  float shine = max(0., dot(n, normalize(view + vec3(.203,.16,-1.))));
  float glitter = pow(shine, 515.);
  float band = exp(-46. * pow(abs(ray - .20 - .07 * near), 2.));
  float fresnel = pow(1. - clamp(dot(view, n), 0., 1.), 3.);
  float light = clamp(.48 + n.z * 2.2 + 1.9 * height + .28 * (wash - .5), 0., 1.);
  vec3 deep = night ? vec3(.018,.078,.181) : vec3(.096,.405,.62);
  vec3 shallow = night ? vec3(.022,.19,.31) : vec3(.074,.664,.665);
  vec3 sky = night ? vec3(.105,.19,.39) : vec3(.56,.777,.91);
  vec3 water = mix(deep, shallow, smoothstep(.42,1.18,near + wash*.12));
  water *= .68 + light * .63;
  water *= 1. - .19 * smoothstep(.43,.69,ray) * (1.-near*.75);
  water = mix(water, sky, fresnel * .40);
  vec3 sun = night ? vec3(.55,.73,.99) : vec3(1.,.85,.52);
  float ribbon = max(0., .68 + a.y * 1.3 + b.x * .9);
  water += sun * band * (.11 + .17 * fresnel) * ribbon;
  water += sun * glitter * (.09 + band * .91) * (1. + b.x);
  // Broken white crests catch grazing light in the foreground.
  float foam = smoothstep(.089,.125,height + .046*a.x + .027*b.y);
  water += (night ? vec3(.24,.34,.48) : vec3(.84,.93,.91)) * foam * near;
  // Broader, hazier reflections in the distance.
  float haze = smoothstep(.0,.36,near);
  water = mix(night ? vec3(.049,.10,.205) : vec3(.64,.78,.87), water, .4 + .6*haze);
  water += sun * band * (.24 + .46 * b.x) * (1. - haze);
  // A second band is the warm reflection under the lantern.
  if (night) {
    water += vec3(1.,.61,.24) * exp(-1000. * pow(abs(ray-.345 + a.x*.06), 2.))
      * (.33 + a.y * .54) * (1. - smoothstep(.03,.44,near));
  }
  color = vec4(water, 1.);
}`

// A missing or lost WebGL context leaves the painted sea and animated
// surface highlights in place. No renderer is needed to read the page.
export function createOcean(signal, redraw) {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  let mesh = createMesh(gl)
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    mesh = null
  }, { signal })
  canvas.addEventListener('webglcontextrestored', () => {
    mesh = createMesh(gl)
    redraw()
  }, { signal })
  return {
    render: (ctx, scene) => mesh?.render(ctx, scene),
    dispose: () => mesh?.dispose(),
  }
}

function createMesh(gl) {
  const canvas = gl.canvas
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }
  gl.useProgram(program)
  const location = name => gl.getUniformLocation(program, name)
  const clock = location('time'), eye = location('eye'), crop = location('crop')
  const night = location('night'), ripple = location('touch'), columns = location('columns')
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  const noise = new Uint8Array(256 * 256 * 2)
  // Stable sea texture across context restoration and route changes.
  let seed = 3853
  for (let i = 0; i < noise.length; i++) {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0
    noise[i] = seed >>> 24
  }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, 256, 256, 0, gl.RG, gl.UNSIGNED_BYTE, noise)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.enable(gl.DEPTH_TEST)
  const fullWidth = 1740
  const fullColumns = 196
  let maxWidth = fullWidth, netOverruns
  let outputWidth, outputHeight
  return {
    render(ctx, scene) {
      if (!maxWidth || gl.isContextLost()) return false
      const { time, viewX, viewY, left, width, touch } = scene
      if (outputWidth !== ctx.canvas.width || outputHeight !== ctx.canvas.height) {
        outputWidth = ctx.canvas.width
        outputHeight = ctx.canvas.height
        maxWidth = fullWidth
        netOverruns = undefined
      }
      const w = Math.min(outputWidth, maxWidth)
      const h = Math.round(w * 143 / width)
      if (!w || h <= 2 || !Number.isFinite(h)) return false
      const resized = canvas.width !== w || canvas.height !== h
      if (resized) {
        if (canvas.width !== w) canvas.width = w
        if (canvas.height !== h) canvas.height = h
        gl.viewport(0, 0, w, h)
      }
      const columnCount = maxWidth === fullWidth ? fullColumns : fullColumns / 2
      gl.uniform1f(clock, time)
      gl.uniform2f(eye, viewX * .72, viewY * .38)
      gl.uniform2f(crop, left, width)
      gl.uniform1f(columns, columnCount)
      gl.uniform1i(night, scene.night)
      gl.uniform3f(ripple, touch.x, touch.z, time - touch.time)
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (columnCount + 1) * 2, 104)
      // Discard the fractional row beyond the far edge of the mesh.
      ctx.save()
      ctx.globalAlpha = .86
      const start = performance.now()
      ctx.drawImage(canvas, 0, 2, w, h - 2, left, 314, width, 143)
      const elapsed = performance.now() - start
      ctx.restore()
      if (resized || netOverruns === undefined) netOverruns = 0
      else if (elapsed > 1000 / 30) netOverruns++
      else netOverruns = Math.max(0, netOverruns - 1)
      if (netOverruns === 5) {
        if (maxWidth === fullWidth && w > 1) maxWidth = Math.round(w / 2)
        else this.dispose()
      }
      return true
    },
    dispose() {
      if (!maxWidth) return
      maxWidth = 0
      gl.useProgram(null)
      gl.deleteTexture(texture)
      gl.deleteProgram(program)
    },
  }
}
