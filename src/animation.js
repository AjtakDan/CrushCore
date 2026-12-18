import { M, pi, cyl, group, V, box, bake, lamp, rod } from './metal.js'
import { hull } from './fracture.js'
import { Envelope, smooth, cycle, stroke, interval } from './contact.js'
import { model, placements } from './machines.js'
const clamp = (x) => Math.min(1, Math.max(0, x))
function support(scene, i) {
  i = original[i] ?? i
  const [x, y, z, angle] = placements[i],
    g = group(scene, x, 0, z)
  g.rotation.y = angle
  const h = y + 1.029
  if ([6, 7, 8, 9, 10].includes(i)) {
    box(g, M.iron, 0, y - h / 2, 0, 0.53, h, 0.52, 0.039)
    box(g, M.dark, 0, y - 0.103, 0, 0.77, 0.21, 0.69)
    box(g, M.steel, 0, -0.965, 0, 0.75, 0.152, 0.79)
    for (const a of [-1, 1]) rod(g, M.chrome, [a * 0.26, -0.95, 0.22], [a * 0.26, y - 0.092, 0.22], 0.038)
    if (i === 7 || i === 9) {
      box(g, M.stripe, 0, 0.45, 0.266, 0.497, 0.13, 0.025)
      lamp(g, 0, 0.986, 0.274, 0.261, 0.049, true)
    }
  } else if (i === 1) {
    for (const a of [-1, 1]) box(g, M.dark, a * 1.35, -0.52, 0, 0.682, 1.02, 0.68)
  } else if (i === 3 || i === 4) {
    const shift = i === 3 ? 0.17 : -0.05
    box(g, M.dark, shift, -0.255, 0, 1.32, 0.2, 0.91)
    box(g, M.silver, shift, -0.322, 0, 1.42, 0.067, 1.025)
  } else if (i === 2) {
    for (const d of [-1, 1]) {
      cyl(g, M.steel, d * 0.955, 4.217, 0, 0.12, 1.77)
      cyl(g, M.iron, d * 0.955, 4.86, 0, 0.176, 0.43)
      cyl(g, M.yellow, d * 0.955, 4.965, 0, 0.227, 0.25)
    }
  } else if (!i) {
    cyl(g, M.steel, 0, 4.75, 0, 0.354, 1.39)
    box(g, M.dark, 0, 5.3, 0, 12, 0.46, 1.42)
    for (let a of [-1, 1]) box(g, M.iron, a * 4.86, 2.1, 0, 0.63, 6.18, 0.85)
  }
  return bake(g)
}

// A shared station has one set of guideways. The unselected tool retracts
// into the service bay. This affects presentation only, never game production.
const original = { 12: 3, 13: 4, 14: 7, 15: 9, 17: 11 }
const pairs = [
  [3, 12],
  [4, 13],
  [7, 14],
  [9, 15],
  [11, 17],
]
const partner = Object.fromEntries(
  pairs.flatMap(([a, b]) => [
    [a, b],
    [b, a],
  ]),
)
const alongX = V(1, 0, 0),
  againstX = V(-1, 0, 0),
  up = V(0, 1, 0)
const origin = V(),
  direction = V(),
  tip = V(),
  end = V()
const side = [1, 3, 4, 12, 13]

export class Rigs {
  constructor(scene) {
    this.scene = scene
    this.units = []
    this.press = 0
    this.clock = 0
    this.release = 1
    this.slots = pairs.map(([a, b], j) => ({ a, b, next: 10 + j * 3, selected: b }))
  }
  install(levels, live = false) {
    levels.forEach((l, i) => {
      let u = this.units[i]
      if (!l) {
        if (u) {
          u.g.visible = u.mount.visible = u.active = false
          u.pending = null
          u.pulse = u.l = 0
          if (u.ray) u.ray.visible = false
        }
        if (i === 2) this.press = 0
        return
      }
      if (!u) {
        u = this.units[i] = model(i)
        u.mount = support(this.scene, i)
        const [x, y, z, a, scale] = placements[i]
        this.scene.add(u.g)
        u.g.position.set(x, y, z)
        u.g.rotation.y = a
        u.g.scale.setScalar(scale)
        u.point = V()
        u.pulse = 0
        u.flip = 1
        u.index = 0
        u.last = -2
        u.active = true
        u.deploy = 1
        if ([7, 10, 14, 15].includes(i)) {
          u.ray = cyl(
            this.scene,
            i === 15 ? M.light : M.ice,
            0,
            0,
            0,
            i === 7 ? 0.016 : i === 14 ? 0.031 : 0.047,
            1,
            12,
          )
          u.ray.visible = false
          u.ray.castShadow = false
        }
      }
      if (!u.l || !live) u.g.visible = u.mount.visible = u.active = true
      u.set(l)
    })
    for (const slot of this.slots) {
      const a = this.units[slot.a],
        b = this.units[slot.b]
      if (!a?.l || !b?.l || !live || (a.active && b.active)) {
        slot.selected = b?.l ? slot.b : slot.a
        slot.goal = slot.selected
        slot.next = this.clock + 9 + (slot.b - 12) * 2
        for (const u of [a, b]) {
          if (!u) continue
          u.g.visible = u.mount.visible = u.active = !!u.l && u.i === slot.selected
          u.deploy = u.active ? 1 : 0
          if (u.ray) u.ray.visible = false
        }
      }
    }
  }
  focus(i, t, seconds = 8) {
    const s = this.slots.find((s) => s.a === i || s.b === i)
    if (!s || !this.units[i]?.l) return
    s.goal = i
    s.next = t + seconds + 1
  }
  switchStations(t, dt) {
    for (const s of this.slots) {
      if (!this.units[s.a]?.l || !this.units[s.b]?.l) continue
      if (t >= s.next) {
        s.goal = partner[s.selected]
        s.next = t + 15
      }
      let u = this.units[s.selected]
      if (s.goal !== s.selected) {
        if (u.pending?.count) continue
        u.deploy = Math.max(0, u.deploy - dt * 2.15)
        u.active = false
        u.pending = null
        u.last = -2
        if (u.ray) u.ray.visible = false
        if (!u.deploy) {
          u.g.visible = u.mount.visible = false
          s.selected = s.goal
          u = this.units[s.selected]
          u.g.visible = u.mount.visible = true
        }
      } else {
        u.deploy = Math.min(1, u.deploy + dt * 2.15)
        u.active = u.deploy >= 1
      }
      const [x, y, z] = placements[u.i]
      const k = 1 - smooth(u.deploy)
      if ([3, 4, 12, 13].includes(u.i)) u.g.position.x = x + Math.sign(x) * k * 4.5
      else if (u.i === 11 || u.i === 17) u.g.position.y = y - k * 0.57
      else u.g.position.z = z - k * 3.25
    }
  }
  hit(i, t, event) {
    let u = this.units[i]
    if (!u?.active) {
      if (!event.count) return false
      u = this.units[partner[i]]
      if (!u?.active) u = this.units[0]
      if (!u?.active) return false
      event.source = i
      event.i = i = u.i
    }
    if (this.closed) {
      // Keep at most one complete cycle in reserve. The economy has already
      // credited every object represented by a high-throughput batch.
      if (event.count) this.finish = event
      return false
    }
    if (t - u.last < interval[i] || u.pending || (side.includes(i) && this.clearance > 0.01)) {
      if (!event.count) return false
      if (u.pending) u.pending = event
      else this.finish = event
      return true
    }
    u.last = t
    u.flip *= -1
    u.index++
    u.pending = event
    u.windup = stroke[i] * (i === 1 && u.flip === 1 ? 1.12 : 1)
    return true
  }
  step(t, dt, m, contact, heat, lift = 0, target) {
    this.clock = t
    if (this.material !== m) {
      this.material = m
      this.stock = new Envelope(hull(m), target?.root.rotation.y ?? 0.56)
      this.finish = null
    }
    const stock = this.stock
    const width = target?.width || m.size
    const height = target?.height || m.size
    stock.resize(width, height)
    this.closed = !!(target?.wait > 0 || lift < -0.008)
    this.release = clamp(this.release + (this.closed ? -6.5 : 10) * dt)
    this.switchStations(t, dt)
    const p = this.units[2]
    const age = t - (p?.last ?? -2) - stroke[2]
    // Compression starts only after the platen physically reaches the stock.
    this.press = p?.active ? smooth(age / 0.216) * (1 - smooth((age - 0.321) / 0.368)) * this.release : 0
    this.clearance = p?.active ? smooth((age + 0.248) / 0.154) * (1 - smooth((age - 0.434) / 0.236)) : 0
    if (!this.closed && this.finish) {
      const event = this.finish
      this.finish = null
      this.hit(event.i, t, event)
    }
    for (const u of this.units) {
      if (!u?.g.visible) continue
      const { i, g, point } = u,
        [x, y, z, a, scale] = placements[i]
      if (u.beacon) u.beacon.material.opacity = Math.max(0, u.until - t) * 1.3
      const elapsed = t - u.last
      let strike = u.pending && elapsed >= u.windup
      if (this.closed || (side.includes(i) && this.clearance > 0.01)) {
        if (u.pending?.count) this.finish = u.pending
        strike = false
        u.pending = null
      }
      u.pulse = strike ? 1 : cycle(i, elapsed, u.windup)
      const f = u.pulse * this.release,
        withdraw = Math.max(this.clearance, 1 - this.release)
      const top = 0.05 + height
      point.set(0, top, 0)
      let touching = true
      if (i === 1) {
        u.pair.forEach((head, j) => {
          const firing = j === (u.flip + 1) * 0.5
          const gun = head.parent
          gun.getWorldPosition(origin)
          direction.set(0, -1, 0).transformDirection(gun.matrixWorld)
          const distance = stock.travel(origin, direction)
          const drive = Math.max(0, Number.isFinite(distance) ? distance - 0.035 : 0)
          head.position.y = -0.028 - (((firing ? f : 0) * drive) / 0.59) * (1 - withdraw)
          head.userData.shaft.scale.y = 1 + Math.max(0, -head.position.y - 0.36)
          if (firing) {
            point.copy(origin).addScaledVector(direction, drive)
            touching = Number.isFinite(distance)
          }
        })
      }
      if (i === 3) {
        u.blade.rotation.z = -t * 22.2
        const cy = Math.max(0.768, 0.05 + height * 0.508 + 0.053 * Math.cos(t * 2.7))
        const layer = z + 0.256 * scale
        touching = stock.point(origin.set(-2, cy, layer), alongX, point)
        if (!touching) stock.face(origin, point)
        const cut = 0.019 + 0.076 * clamp(target?.strain?.y || 0)
        const px = point.x - 0.645 * scale + f * cut - withdraw * 0.5
        u.end.position.x = (px - x) / scale
        u.end.position.y = (cy - y) / scale
        // Guard moves with the blade, the elbow rocks about its bearing.
        u.arm.rotation.z = 0.014 * Math.sin(t * 2.7)
        u.end.position.applyAxisAngle(direction.set(0, 0, 1), -u.arm.rotation.z)
      }
      if (i === 4) {
        const cy = 0.05 + height * 0.486
        touching = stock.point(origin.set(2, cy, z), againstX, point)
        const bore = 0.037 + 0.116 * clamp(target?.strain?.z || 0)
        u.sled.position.x =
          (point.x - x) / scale + 1.446 - f * bore + 0.011 * Math.sin(136 * t) + withdraw * 0.48
        u.bit.rotation.x = 37 * t
        u.bit.position.y = (cy - y) / scale
      }
      if (i === 5) {
        u.rotors.forEach((o, j) => (o.rotation.x = (j ? -1 : 1) * (t * 5.87 + f * 0.23)))
        g.position.y = y - 0.021 + 0.038 * f - (1 - this.release) * 0.21
        point.set(0, 0.067, Math.min(0.456, width * 0.24))
      }
      if (i === 6) {
        u.weight.position.y = 0.724 + 1.89 * (1 - f) ** 0.81
        point.set(0, 0.052, -Math.min(width * 0.31, 0.47))
      }
      if ((i >= 7 && i <= 10) || i === 14 || i === 15) {
        const body = u.top || u.barrel
        const py = y + body.position.y * scale
        body.rotation.x =
          Math.atan2(py - (0.05 + height * 0.57), Math.hypot(x, z)) + 0.028 * Math.sin(t * 2.76)
        if (u.spinner) {
          u.spinner.rotation.z = t * (i === 10 ? 3.5 : 1.55)
          u.spinner.position.z = 0.34 - f * (i === 9 ? -0.06 : 0.107)
        }
        if (i === 14) u.nozzle.position.z = 0.32 + 0.29 * f
        if (i === 15) {
          u.gun.position.z = elapsed < u.windup ? 0.02 * f : -0.255 * f
          for (const strip of u.charge) strip.scale.z = 0.06 + 0.94 * f
        }
        body.localToWorld(
          origin.set(
            0,
            0,
            i === 14
              ? u.nozzle.position.z + 0.45
              : i === 15
                ? u.gun.position.z + 0.994
                : u.spinner.position.z + 0.69,
          ),
        )
        stock.face(origin, point)
        if (u.ray) {
          u.ray.visible =
            u.active && !this.closed && f > (i === 15 ? 0.56 : 0.41) && (i !== 15 || elapsed >= u.windup)
          if (u.ray.visible) {
            u.ray.position.copy(origin).lerp(point, 0.5)
            u.ray.scale.y = origin.distanceTo(point)
            u.ray.quaternion.setFromUnitVectors(up, end.copy(point).sub(origin).normalize())
          }
        }
      }
      if (i === 11) {
        u.field.rotation.y = t * 0.66
        u.field.position.y = 0.041 + f * 0.115
        u.field.scale.setScalar(1 - 0.083 * f)
        stock.face(origin.set(0, 0.34, 1.42), point)
      }
      if (i === 12) {
        u.wheels.forEach((wheel, j) => (wheel.rotation.z = (j ? 1 : -1) * t * 18.6))
        const cy = Math.max(0.921, 0.05 + height * 0.543)
        const layer = z + 0.11 * scale
        let cx = -0.58
        let found = false
        for (const d of [-1, 1]) {
          const oy = cy + d * 0.39 * scale
          if (stock.point(origin.set(-2, oy, layer), alongX, tip) && (!found || tip.x < cx)) {
            point.copy(tip)
            cx = tip.x
            found = true
          }
        }
        touching = found
        u.slide.position.x = (cx - x) / scale - 1.934 + 0.059 * f - 0.49 * withdraw
        u.carrier.position.y = (cy - y) / scale
      }
      if (i === 13) {
        const head = u.index % 5
        u.sled.position.x = (width * 0.48 - x) / scale + 1.47 + 0.48 * withdraw
        u.chisels.forEach((tool, j) => {
          const ok = stock.point(
            origin.set(2, y + tool.position.y * scale, z + tool.position.z * scale),
            againstX,
            tip,
          )
          const surface = ((ok ? tip.x : width * 0.46) - x) / scale - u.sled.position.x + 0.571
          const k = j === head ? f : 0.5 + 0.46 * Math.sin(t * 27 + j * 2)
          tool.position.x = surface + 0.236 * (1 - k) - 0.028 * k + 0.48 * withdraw
          if (j === head) {
            point.copy(tip)
            touching = ok
          }
        })
      }
      if (i === 16) {
        u.hub.rotation.y = t * 1.52
        u.cut.forEach((blade, j) => {
          const angle = u.hub.rotation.y + (j * 2 * pi) / 3
          const sx = Math.sin(angle),
            sz = Math.cos(angle)
          const ok = stock.point(origin.set(sx * 1.5, 0.27, sz * 1.5), direction.set(-sx, 0, -sz), tip)
          blade.position.z = ok
            ? Math.min(1.28, Math.hypot(tip.x, tip.z) + 0.336 - 0.083 * f + 0.24 * withdraw)
            : 1.23
          if (j === 0) {
            point.copy(tip)
            touching = ok
          }
        })
      }
      if (i === 17) {
        u.stator.rotation.y = -t * 0.32
        u.cage.rotation.y = t * 1.047
        u.cage.position.y = 0.064 + 0.25 * f
        for (const lens of u.lenses) lens.position.z = 1.58 - 0.264 * f
        stock.face(origin.set(0, 0.35, 1.26), point)
      }
      // Clamp wind-up to the contact pose for the first rendered frame even on
      // a missed vsync. Keep the point immutable for delayed audio and debris.
      if (strike) {
        const e = u.pending
        u.pending = null
        if (touching) {
          e.point = point.clone()
          contact(e)
          if (target?.wait > 0) this.closed = true
        } else if (e.count) this.finish = { ...e, i: 0 }
      }
    }
    this.align(height)
    return this.press
  }
  follow(target) {
    if (target.height > 0 && !this.closed) this.align(target.height)
  }
  align(height) {
    const h = this.units[0],
      p = this.units[2]
    const seat = p?.active ? p.pulse * this.release : 0
    if (h?.active) {
      // Both stationary transforms are assigned exactly once in install().
      const home = Math.max(1.642, height + 0.338)
      const travel = home - height - 0.058
      const f = Math.max(seat, h.pulse * this.release)
      h.head.position.y = (home - f * travel - h.g.position.y) / h.g.scale.y
      h.head.userData.shaft.scale.y = 1 + Math.max(0, -h.head.position.y - 0.305)
    }
    if (p?.active) {
      const py = 2.327 - (2.327 - height - 0.032) * seat
      p.press.position.y = (py - p.g.position.y) / p.g.scale.y
      p.struts.scale.y = 0.45 - p.press.position.y
    }
  }
}
