import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createOcean } from '../../src/components/home/coast-water.js'

test('the sea keeps moving at a lower resolution only after sustained slow transfers', t => {
  let now = 0
  t.mock.method(performance, 'now', () => now)

  const surface = Object.assign(new EventTarget(), { width: 0, height: 0 })
  let mesh = { vertices: 0, rows: 0 }
  const gl = new Proxy({
    canvas: surface,
    getProgramParameter: () => true,
    isContextLost: () => false,
    drawArraysInstanced(_mode: number, _first: number, vertices: number, rows: number) {
      mesh = { vertices, rows }
    },
  }, {
    get: (target, key) => Reflect.get(target, key) ?? (() => undefined),
  })
  Object.assign(surface, { getContext: () => gl })
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: () => surface },
  })
  t.after(() => { Reflect.deleteProperty(globalThis, 'document') })

  const ocean = createOcean(new AbortController().signal, () => {})
  assert.ok(ocean)
  const scene = { time: 0, viewX: 0, viewY: 0, left: 0, width: 1210, night: false, touch: { x: 0, z: 0, time: -10 } }

  const canvas = { width: 1440 }
  const paint = (cost: number) => {
    let copiedWidth = 0
    ocean.render({
      canvas,
      save() {},
      restore() {},
      drawImage(source: HTMLCanvasElement) {
        copiedWidth = source.width
        now += cost
      },
    }, scene)
    return copiedWidth
  }

  for (const cost of [130, 3, 2, 60, 4, 5, 70, 2]) assert.equal(paint(cost), 1440)
  const full = mesh
  let detail = 1440
  for (let i = 0; i < 12 && detail === 1440; i++) detail = paint(50)
  assert.ok(detail > 0 && detail < 1440, 'reduce the water buffer and keep drawing waves')
  assert.ok(mesh.vertices > 0 && mesh.vertices < full.vertices, 'submit fewer vertices per wave row')
  assert.equal(mesh.rows, full.rows)
  for (let i = 0; i < 24; i++) assert.equal(paint(5), detail)

  canvas.width = 390
  assert.equal(paint(120), 390)
  assert.equal(paint(4), 390)
  let phoneDetail = 390
  for (let i = 0; i < 12 && phoneDetail === 390; i++) phoneDetail = paint(50)
  assert.ok(phoneDetail > 0 && phoneDetail < 390)
  canvas.width = 1440
  assert.equal(paint(5), 1440, 'avoid stretching the phone buffer across a larger viewport')
  assert.deepEqual(mesh, full)

  for (let i = 0; i < 28; i++) paint(55)
  assert.equal(paint(5), 0, 'stop copying when even the smaller surface blocks the animation')
  ocean.dispose()
})
