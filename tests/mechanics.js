import { build } from 'esbuild'
import { strict as assert } from 'node:assert'
import { materials } from '../src/materials.js'
import { response } from '../src/response.js'
// Run the real Three.js graph without a GPU. Only texture painting is stubbed.
const src = `
export {Scene,Vector3} from 'three'
export {finish} from './src/metal.js'
export {Target} from './src/fracture.js'
export {Rigs} from './src/animation.js'
`
const bundle = await build({
  stdin: { contents: src, resolveDir: process.cwd() },
  bundle: true,
  format: 'esm',
  write: false,
  loader: { '.png': 'empty' },
})
const { Scene, Vector3, finish, Target, Rigs } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
)
globalThis.Image = class {
  async decode() {}
}
const canvas = { getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }
globalThis.document = { createElement: () => canvas }
await finish()
const scene = new Scene(),
  rigs = new Rigs(scene),
  stock = new Target(scene)
rigs.install(Array(18).fill(10))
const transforms = () =>
  [0, 2]
    .flatMap((i) => [rigs.units[i].g, rigs.units[i].mount])
    .map((g) => {
      g.updateMatrix()
      return g.matrix.toArray()
    })
const fixed = transforms()
let time = 0,
  total = 0
for (const m of materials) {
  const f = response(m)
  assert(Number.isFinite(f.pitch) && f.cells >= 25)
  stock.change(m)
  const pooled = stock.cells.map((q) => q.body.o)
  const dt = 1 / 60
  for (let frame = 0; frame < 148; frame++) {
    time += dt
    if (frame === 2 || frame === 76) rigs.hit(0, time, { i: 0, count: 1 })
    const press = rigs.step(
      time,
      dt,
      m,
      (e) => {
        assert.equal(stock.lift, 0)
        assert(e.point instanceof Vector3 && e.point.toArray().every(Number.isFinite))
        stock.react(e)
      },
      0,
      stock.lift,
      stock,
    )
    stock.step(dt, 0.36, press, false)
    rigs.follow(stock)
    assert.deepEqual(transforms(), fixed)
    assert(stock.lift >= -1 && stock.lift <= 0)
    if (stock.lift < 0) assert(Math.abs(stock.root.position.y - 0.05 - m.size * (0.5 + stock.lift)) < 1e-6)
    for (const b of stock.debris.active) assert(b.o.position.toArray().every(Number.isFinite) && b.mass > 0)
    total++
  }
  assert(stock.cells.every((q, i) => q.body.o === pooled[i]))
  assert(stock.debris.active.length <= stock.cells.length)
  assert(stock.cycle >= (m.i + 1) * 3)
}
console.log(
  total +
    ' steps across 43 stock shapes, fixed supports, loading, contacts, mass and fragment reuse passed',
)
