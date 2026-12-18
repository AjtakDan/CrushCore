import * as T from 'three'
const V = () => new T.Vector3(),
  vec = V(),
  dir = V()
const C = Math.cos(0.35),
  S = Math.sin(0.35)
const tray = (p) => {
  const x = p.x - 1.42,
    z = p.z - 2.52
  return vec.set(C * x - S * z, p.y + 0.978, S * x + C * z)
}
// Project the actual cell vertices onto the local floor normal. Irregular
// pieces rock on their corners instead of sinking into the steel deck.
const down = V(),
  inverse = new T.Quaternion()
function support(b) {
  const o = b.o
  down.set(0, -1, 0).applyQuaternion(inverse.copy(o.quaternion).invert()).multiply(o.scale)
  let bottom = 0
  for (const p of b.hull) bottom = Math.max(bottom, p.dot(down))
  return bottom
}
// Detached cells keep their real stock geometry and leave the delivery carriage.
export class Debris {
  constructor(scene) {
    this.scene = scene
    this.active = []
    this.clock = 0
    this.time = 0
  }
  release(q, m, profile, tool, early = false) {
    const body = q.body
    if (body.live) this.retire(body)
    const o = body.o
    q.o.updateWorldMatrix(true, false)
    q.o.matrixWorld.decompose(o.position, o.quaternion, o.scale)
    o.visible = true
    body.scale.copy(o.scale)
    body.live = true
    body.time = 0
    body.asleep = body.split = body.caught = false
    body.profile = profile
    body.tool = tool
    body.mass = q.volume * profile.density
    body.radius = q.radius
    body.surface = m
    body.life = 1.38 + q.threshold * 0.84
    this.active.push(body)
    // Bottom cells buckle under their neighbours. A minority carry the impulse far.
    const lift = q.center.y * 0.5 + 0.5,
      angle = q.spin * 2
    const light = T.MathUtils.clamp((0.082 / body.mass) ** 0.32, 0.45, 1.68)
    const side = early ? 1.6 : tool === 2 ? 3.5 : tool === 5 ? 0.73 : 2.56
    const gain = light * (0.43 + 0.75 * lift + 0.52 * Math.abs(angle)) * (early ? 0.82 : 1)
    const v = body.v,
      p = o.position
    v.set(p.x + 0.27 * angle, 0, p.z + 0.19)
      .normalize()
      .multiplyScalar(side * gain)
    v.y = gain * (0.24 + lift * (tool === 2 ? 0.32 : 1.55) + profile.brittle * 0.52)
    if (tool === 3 || tool === 12) {
      v.x -= 1.62 * light
      v.y -= 0.91
      v.z += 1.75 * light
    }
    if (tool === 4 || tool === 13) {
      v.x += 2.45 * light
      v.z += angle
    }
    if (tool === 15 || tool === 6) v.z += 1.92 * gain
    if (tool === 5 || tool === 17 || profile.inward) v.multiplyScalar(-0.66)
    if (tool === 16) {
      v.x += p.z * 3.1
      v.z -= p.x * 3.1
    }
    if (profile.magnetic) v.multiplyScalar(0.62)
    if (q.collect && tool !== 5 && tool !== 17) {
      // Angled deflectors guide front segments down the chute.
      v.x = (1.34 - p.x) * 1.93
      v.z = (2.51 - p.z) * 1.96
      v.y = 0.79 + 0.52 * lift
    }
    body.w.set(2 * angle + 1.3, angle * 2.7 - 0.81, 0.93 - angle).multiplyScalar(light * 2.24)
    q.gone = true
    q.o.visible = false
    if (q.parts.children.length) {
      o.add(q.parts)
      q.parts.position.setScalar(0)
      q.parts.rotation.set(0, 0, 0)
      q.parts.scale.setScalar(1)
      q.parts.visible = true
    }
  }
  register(q, mat) {
    const o = new T.Mesh(q.geom, mat)
    o.visible = false
    o.castShadow = o.receiveShadow = true
    this.scene.add(o)
    const hull = [],
      points = q.geom.getAttribute('position')
    for (let i = 0; i < points.count; i++) {
      const point = V().fromBufferAttribute(points, i)
      if (!hull.some((p) => p.distanceToSquared(point) < 1e-10)) hull.push(point)
    }
    q.body = { o, hull, v: V(), w: V(), scale: V(), live: false }
  }
  retire(b) {
    b.o.visible = b.live = false
    const i = this.active.indexOf(b)
    if (i >= 0) this.active.splice(i, 1)
  }
  remove(q) {
    if (q.body.live) this.retire(q.body)
    q.body.o.removeFromParent()
  }
  tick(dt, quality, heat) {
    this.clock += Math.min(0.06, dt)
    const h = 1 / 120
    while (this.clock >= h) {
      this.clock -= h
      this.time += h
      for (let j = this.active.length - 1; j >= 0; j--) {
        const b = this.active[j],
          { v, w, o, profile: f } = b,
          p = o.position
        const age = (b.time += h)
        if (age > b.life || p.y < -1.32) {
          this.retire(b)
          continue
        }
        if (age > 0.38 && b.asleep) {
          b.asleep = false
        }
        if (b.asleep) continue
        const r = b.radius * (b.split ? 0.69 : 1)
        if (f.magnetic || b.tool === 17) {
          const k = age < 0.29 ? -19 : 6
          v.x += p.x * k * h
          v.z += p.z * k * h
        }
        v.y -= h * (f.inward ? 10.3 : 15.8)
        p.addScaledVector(v, h)
        o.rotation.x += w.x * h
        o.rotation.y += w.y * h
        o.rotation.z += w.z * h
        const rad = Math.hypot(p.x, p.z)
        const loc = tray(p)
        if (!b.caught && p.y < -0.34 && Math.abs(loc.x) < 0.91 && Math.abs(loc.z) < 0.43) {
          b.caught = true
          b.life = Math.max(b.life, age + 1.1)
          v.multiplyScalar(0.4)
        }
        let floor = rad < 2.25 ? (rad < 1.17 ? 0.052 : 0) : -1.09
        if (b.caught) {
          floor = loc.x > 0.52 ? -0.84 : -0.678
          const dz = T.MathUtils.clamp(loc.z, -0.175, 0.175) - loc.z
          p.z += C * dz
          p.x += S * dz
          if (loc.x > 0.57) b.life = Math.min(b.life, age + 0.135)
        } else if (rad < 1.19 && age > 0.37) {
          // Split around the descending pad before the feedstock arrives.
          if (rad < 0.14) {
            v.z += 0.16
          }
          const k = (h * 32) / Math.max(0.15, rad)
          v.x += p.x * k
          v.z += p.z * k
        }
        // The narrow throat breaks down the larger pieces before the belt.
        if (b.caught && !b.split && b.radius > 0.145) {
          b.split = true
          this.onSplit?.(p, b, Math.abs(v.y))
        }
        const restHeight = floor + support(b)
        if (p.y < restHeight) {
          const speed = -v.y
          p.y = restHeight
          v.y = speed > 0.47 ? speed * f.bounce : 0
          const friction = Math.exp(-f.friction * h * 11)
          v.x *= friction
          v.z *= friction
          w.multiplyScalar(0.91)
          w.x += v.z * 0.24
          w.z -= v.x * 0.24
          if (speed > 2.5 && !b.split && (f.brittle > 0.52 || speed > 5.3) && r > 0.118) {
            b.split = true
            this.onSplit?.(p, b, speed)
          }
          if (speed > 1.8 && this.time > (this.nextSound || 0)) {
            this.nextSound = this.time + 0.093
            this.onBounce?.(b, speed)
          }
          if (b.caught) {
            v.x = C * (1.16 + heat * 0.6)
            v.z = -S * (1.16 + heat * 0.6)
          } else if (age < 0.36 && v.lengthSq() < 0.014) b.asleep = true
          else if (age > 0.51 && rad < 2.27) {
            const k = (h * 11) / Math.max(0.25, rad)
            v.x += p.x * k
            v.z += p.z * k
          } else if (floor < -1) b.life = Math.min(b.life, age + 0.24)
        }
        const fade = Math.min(1, (b.life - age) * 6)
        o.scale.copy(b.scale).multiplyScalar(fade * (b.split ? (b.caught ? 0.49 : 0.69) : 1))
      }
      // A rotating subset of pairs keeps contact cost linear at high production.
      const list = this.active,
        n = list.length
      for (let j = 0; j < n; j++) {
        const a = list[j]
        if (a.time < 0.045 || a.time > 0.6 || a.caught) continue
        for (let k = 1; k <= Math.min(n - 1, quality > 1 ? 5 : 2); k++) {
          const b = list[(j + k + Math.floor(this.time * 120) * 5) % n]
          if (a === b || b.caught) continue
          dir.subVectors(a.o.position, b.o.position)
          const gap = a.radius + b.radius,
            rr = dir.lengthSq()
          if (rr >= gap * gap || rr < 1e-8) continue
          dir.multiplyScalar(1 / Math.sqrt(rr))
          const closing = dir.dot(b.v) - dir.dot(a.v)
          if (closing <= 0) continue
          const imp = (closing * 1.18) / (a.mass + b.mass)
          a.v.addScaledVector(dir, imp * b.mass)
          b.v.addScaledVector(dir, -imp * a.mass)
        }
      }
    }
  }
}
