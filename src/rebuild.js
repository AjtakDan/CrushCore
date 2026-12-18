import * as T from 'three'
import { group, glow, M, rim, tau } from './metal.js'

// This sequence runs only after a successful checkpoint and committed rebuild.
// The material elevator stays below the deck until the collection rings retract.
export class Extraction {
  constructor(scene) {
    this.root = group(scene)
    this.rings = [0, 1, 2].map((i) => {
      const ring = group(this.root)
      rim(ring, M.chrome, 0, 0, 0, 0.58 + i * 0.06, 0.042)
      rim(ring, i === 1 ? M.ice : M.orange, 0, 0.003, 0, 0.577 + i * 0.06, 0.023)
      rim(ring, i === 1 ? M.ice : M.orange, 0, 0.003, 0, 0.546 + i * 0.06, 0.016)
      return ring
    })
    const geo = new T.OctahedronGeometry(1)
    const alloy = new T.MeshStandardMaterial({
      color: 0xffe6ad,
      metalness: 0.57,
      roughness: 0.19,
      emissive: 0xff6305,
      emissiveIntensity: 0.42,
      flatShading: true,
    })
    const cuts = new T.EdgesGeometry(geo)
    const edge = new T.LineBasicMaterial({ color: 0xffe8c1 })
    this.shards = Array.from({ length: 24 }, () => {
      const crystal = new T.Mesh(geo, alloy)
      crystal.add(new T.LineSegments(cuts, edge))
      this.root.add(crystal)
      return crystal
    })
    this.flare = glow(this.root, 0, 0.7, 0, 2, 2, 0xff7518)
    delete this.flare.userData.bloom
    this.root.visible = false
  }
  play(r, count) {
    this.count = Math.min(this.shards.length, count)
    this.exposure = r.ren.toneMappingExposure
    this.root.visible = true
    this.time = 0
    r.target.lift = -1
  }
  stop(r) {
    if (!this.root.visible) return
    this.root.visible = false
    r.ren.toneMappingExposure = this.exposure
    r.target.age = 2
    r.target.lift = 0
    r.rigs.closed = false
  }
  step(r, dt) {
    const t = (this.time += dt)
    if (t > 2.42 || r.s.settings.reduced || !r.s.settings.effects) {
      this.stop(r)
      return
    }
    const ramp = (a, b) => T.MathUtils.smoothstep(t, a, b)
    const lift = ramp(0, 0.63),
      pull = ramp(0.97, 1.66),
      drop = ramp(1.58, 2.01)
    const y = 0.18 + lift * 0.68 - drop * 0.98
    const radius = lift * (1 - drop)
    r.ren.toneMappingExposure = this.exposure * (0.43 + 0.57 * ramp(1.48, 2.19))
    r.target.age = Math.max(0, t - 1.97 - dt)
    r.target.lift = ramp(1.97, 2.4) - 1
    this.rings.forEach((g, i) => {
      g.rotation.set((i - 1) * lift * 1.05, t * 2.7 + 0.66 * i, (1 - i) * 0.51 * lift)
      g.position.y = y + (i - 1) * 0.07 * (1 - lift)
      g.scale.setScalar(radius)
    })
    for (const [i, o] of this.shards.entries()) {
      o.visible = i < this.count
      if (!o.visible) continue
      const angle = t * (2.2 + pull) + (tau * i) / this.count
      const xz = (0.95 - 0.81 * pull) * (1 - drop)
      o.position.set(
        xz * Math.cos(angle),
        y + 0.23 * Math.sin(3 * angle + t) * (1 - pull),
        xz * Math.sin(angle),
      )
      o.rotation.set(0.41 * Math.cos(angle), angle, ((i % 3) - 1) * 0.31)
      const size = radius * (0.12 - 0.055 * pull)
      o.scale.set(size, size * 1.8, size)
    }
    this.flare.position.y = y
    this.flare.material.opacity = r.s.settings.bloom * radius * (0.46 + 0.28 * pull)
    this.flare.scale.setScalar(1.48 + pull * 1.2)
  }
}
