import { response } from './response.js'
import { Debris } from './debris.js'
import { faults, scars, appearance } from './damage.js'
import * as T from 'three'
import { V, M, pbr, group, mesh, tau, pi, box, cyl, rim, bolt, band } from './metal.js'
// A closed convex polyhedron is a list of planar convex faces. A cut retains the
// negative half-space and sorts the cut loop in a basis on the bisecting plane.
function clip(faces, n, d, inside = false) {
  const result = [],
    edge = []
  for (const f of faces) {
    const poly = []
    let a = f.p.at(-1),
      da = n.dot(a) - d
    for (const b of f.p) {
      const db = n.dot(b) - d
      if (da > 0 !== db > 0) {
        const c = a.clone().lerp(b, da / (da - db))
        poly.push(c)
        if (!edge.some((q) => q.distanceToSquared(c) < 1e-12)) edge.push(c)
      }
      if (db <= 0) poly.push(b)
      a = b
      da = db
    }
    if (poly.length > 2) result.push({ p: poly, n: f.n, inside: f.inside })
  }
  if (edge.length >= 3) {
    const c = average(edge),
      u = edge[0].clone().sub(c).normalize(),
      v = n.clone().cross(u)
    const angle = (a) => Math.atan2(v.dot(a) - v.dot(c), u.dot(a) - u.dot(c))
    edge.sort((a, b) => angle(a) - angle(b))
    result.push({ p: edge, n, inside })
  }
  return result
}
const average = (points) => points.reduce((a, b) => a.add(b), V()).divideScalar(points.length)
export function hull(m) {
  const shape = m.shape
  let faces = []
  for (let a of [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)])
    for (let k of [-1, 1]) {
      const n = a.clone().multiplyScalar(k),
        u = V(n.z, n.x, n.y),
        v = n.clone().cross(u)
      const p = [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ].map(([x, y]) => n.clone().addScaledVector(u, x).addScaledVector(v, y))
      faces.push({ p, n })
    }
  const cut = (x, y, z, d) => {
    faces = clip(faces, V(x, y, z).normalize(), d)
  }
  if (['Block', 'Layers', 'Case'].includes(shape)) {
    for (let a of [-1, 1])
      for (let b of [-1, 1]) {
        const w = shape === 'Case' ? 1.244 : 1.393
        cut(a, b, 0, w)
        cut(0, a, b, w)
        cut(b, 0, a, w)
      }
  } else {
    const sides = {
      Hex: 6,
      Cylinder: 24,
      Crystal: 6,
      Gem: 9,
      Octahedron: 4,
      Rock: 7,
      Sphere: 14,
      Gear: 16,
      Core: 8,
    }[shape]
    for (let i = 0; i < sides; i++) {
      const x = Math.sin((tau * i) / sides),
        z = Math.cos((tau * i) / sides)
      if (shape === 'Sphere') {
        for (let k = -3; k <= 3; k++) cut(x, Math.tan((pi * k) / 8), z, 0.989)
      } else if (shape === 'Octahedron') {
        for (let a of [-1, 1]) cut(x, a * 0.76, z, 0.59)
      } else {
        cut(x, 0, z, shape === 'Crystal' ? 0.636 : shape === 'Hex' ? 0.89 : 0.96)
        for (let a of [-1, 1]) {
          let d =
            { Rock: 0.833, Gem: a === 1 ? 1.06 : 0.746, Crystal: a === 1 ? 0.731 : 0.951, Core: 0.944 }[
              shape
            ] || 1.337
          cut(
            x,
            a * (shape === 'Gem' && a < 0 ? 0.95 : 1),
            z,
            d + (shape === 'Rock' ? 0.115 * Math.sin(7.5 * i + a) : 0),
          )
        }
      }
    }
  }
  return faces
}
function surface(m) {
  const metallic = m.metal || m.kind === 'field',
    glass = m.kind === 'glass',
    hot = m.kind === 'hot'
  const polished = glass || m.kind === 'crystal'
  const material = pbr(
    m.color,
    metallic ? 0.79 : polished ? 0.31 : 0.18,
    m.rough * 0.86,
    polished ? null : M.scratch,
    {
      vertexColors: true,
      bumpMap: polished ? null : M.scratch,
      bumpScale: m.brittle && !glass ? 0.013 : 0.00064,
      side: T.DoubleSide,
      transparent: glass,
      opacity: glass ? (m.i === 15 ? 0.81 : 0.59) : 1,
      emissive: m.color,
      emissiveIntensity: hot ? 0.33 : m.i > 18 ? 0.15 : 0.012,
    },
  )
  material.forceSinglePass = true
  return material
}
function geometry(faces, c, m) {
  const vs = [],
    stock = [],
    uv = [],
    colors = [],
    interior = [],
    norm = []
  let inside = 0
  function tri(a, b, d, n, k) {
    for (const p of [a, b, d]) {
      interior.push(inside)
      stock.push(p.x, p.y, p.z)
      vs.push(p.x - c.x, p.y - c.y, p.z - c.z)
      norm.push(n.x, n.y, n.z)
      uv.push(
        (Math.abs(n.x) > 0.67 ? p.z : p.x) * 0.5 + 0.5,
        (Math.abs(n.y) > 0.67 ? p.z : p.y) * 0.5 + 0.5,
      )
      let h = k
      if (m.shape === 'Layers') h *= Math.floor((p.y + 1) * 8) % 2 ? 0.46 : 1
      colors.push(h, h, h)
    }
  }
  for (const f of faces) {
    inside = f.inside ? (m.inner ? 2 : 1) : 0
    // Shared, direction-independent displacement keeps adjacent cell edges fitted.
    const border = []
    for (let i = 0; i < f.p.length; i++) {
      const a = f.p[i],
        b = f.p[(i + 1) % f.p.length],
        len = a.distanceTo(b),
        n = Math.ceil(len * 8)
      for (let j = 0; j < n; j++) {
        const v = a.clone().lerp(b, j / n)
        if (j && m.kind !== 'glass') {
          const noise = Math.sin(47 * v.x + 82 * v.y + 126 * v.z) * Math.min(0.034, len * 0.085)
          for (let axis of ['x', 'y', 'z'])
            if (Math.abs(v[axis]) < 0.94) v[axis] += noise * Math.sin(v[axis] * 34 + 1)
        }
        border.push(v)
      }
    }
    const center = average(f.p),
      l = border.length
    const grain = 0.5 + 0.5 * Math.sin(92 * center.x - 51 * center.y + 27 * center.z)
    const shade = !f.inside
      ? 1
      : m.kind === 'hot'
        ? 2.8
        : m.metal
          ? 0.51 + 0.61 * grain
          : m.kind === 'glass' || m.kind === 'crystal'
            ? 0.68 + grain
            : 0.21 + grain * 0.39
    const corners = border.map((p) =>
      p
        .clone()
        .lerp(center, Math.min(0.22, 0.011 / Math.max(0.001, center.distanceTo(p))))
        .addScaledVector(f.n, 0.004),
    )
    for (let i = 0; i < l; i++) {
      const j = (i + 1) % l,
        a = corners[i],
        b = corners[j]
      const middle = center.clone().addScaledVector(f.n, f.inside ? (grain - 0.58) * 0.115 : 0.004)
      const normal = f.inside ? b.clone().sub(a).cross(middle.clone().sub(a)).normalize() : f.n
      tri(middle, a, b, normal, shade)
      const edgeNormal = f.n
        .clone()
        .add(average([a, b]).sub(center).normalize().multiplyScalar(0.38))
        .normalize()
      tri(border[i], border[j], b, edgeNormal, shade * 1.52)
      tri(b, a, border[i], edgeNormal, shade * 1.52)
    }
  }
  const g = new T.BufferGeometry()
  for (const [name, data, size] of [
    ['stock', stock, 3],
    ['insideFace', interior, 1],
    ['position', vs, 3],
    ['uv', uv, 2],
    ['normal', norm, 3],
    ['color', colors, 3],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(data, size))
  return g
}
// A jacket panel follows its nearest fracture cell, so components tear off with
// the metal that carried them. Geometry is shared by the hardware library.
function jacket(m, root, cells) {
  function place(x, y, z, angle) {
    let base = root,
      loc = V(x, y, z)
    if (cells) {
      const nearest = cells.reduce((best, c) =>
        c.center.distanceToSquared(loc) < best.center.distanceToSquared(loc) ? c : best,
      )
      base = nearest.parts
      loc.sub(nearest.center)
    }
    const p = group(base, ...loc.toArray())
    p.rotation.y = angle
    return p
  }
  if (m.i === 40) {
    const safe = place(0, 0, 1.022, 0)
    cyl(safe, M.iron, 0, 0, 0.03, 0.472, 0.11, 24, 'z')
    rim(safe, M.brass, 0, 0, 0.101, 0.39, 0.057, 'z')
    cyl(safe, M.chrome, 0, 0, 0.131, 0.15, 0.13, 12, 'z')
    for (let k = 0; k < 6; k++) {
      const g = group(safe, 0, 0, 0.142)
      g.rotation.z = (k * pi) / 3
      box(g, M.silver, 0, 0.211, 0, 0.067, 0.29, 0.052)
      bolt(g, 0, 0.32, 0.022, 0.053)
    }
  }
  if (m.i === 27 || m.i === 41) {
    for (let j = 0; j < 7; j++) {
      const a = (j * tau) / 7,
        g = place(0.45 * Math.sin(a), 0, 0.45 * Math.cos(a), a)
      if (m.i === 27) cyl(g, M.iron, 0, 0, 0, 0.063, 1.97, 9)
      else {
        const crystal = cyl(g, M.ice, 0, 0.14, 0, 0.156, 0.86, 5, 'y', 0.014)
        crystal.rotation.x = 0.59
      }
    }
  }
  if (m.shape === 'Gear') {
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16,
        g = place(Math.sin(a), 0, Math.cos(a), a)
      box(g, M.iron, 0, 0, 0.055, 0.217, 1.56, 0.23, 0.033)
      box(g, M.silver, 0, 0, 0.157, 0.139, 1.44, 0.037, 0.012)
      if (!(i % 2)) bolt(place(0.67 * Math.sin(a), 1, 0.67 * Math.cos(a), a), 0, 0, 0, 0.072, 'y')
    }
  } else if (m.shape === 'Case') {
    for (let i = 0; i < 4; i++) {
      const a = (i * pi) / 2
      for (let y of [-0.61, 0.61]) {
        const g = place(Math.sin(a), y, Math.cos(a), a)
        box(g, M.iron, 0, 0, 0.011, 1.64, 0.211, 0.119)
        box(g, m.i === 21 ? M.ice : M.stripe, 0, 0, 0.074, 1.146, 0.102, 0.008, 0)
        for (let d of [-1, 1]) bolt(g, d * 0.718, 0, 0.071, 0.061)
      }
      for (let j = -2; j <= 2; j++) {
        const g = place(Math.sin(a), j * 0.13, Math.cos(a), a)
        box(g, M.black, 0, 0, 0.012, 0.75, 0.062, 0.032, 0.011)
      }
    }
  } else if (m.shape === 'Core') {
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4
      for (let y of [-0.265, 0.265]) {
        const g = place(0.958 * Math.sin(a), y, 0.958 * Math.cos(a), a)
        box(g, M.dark, 0, 0, 0, 0.744, 0.142, 0.133, 0.026)
        box(g, m.i === 24 ? M.ice : M.red, 0, 0, 0.07, 0.63, 0.039, 0.037, 0.012)
      }
      const g = place(0.96 * Math.sin(a), 0, 0.96 * Math.cos(a), a)
      cyl(g, M.dark, 0, 0, 0.036, 0.161, 0.093, 8, 'z')
      cyl(g, m.i === 24 ? M.ice : M.light, 0, 0, 0.088, 0.09, 0.047, 12, 'z')
      rim(g, M.chrome, 0, 0, 0.096, 0.112, 0.019, 'z', 16)
    }
  } else if (m.shape === 'Layers') {
    for (let i = 0; i < 4; i++)
      for (let j = -4; j <= 4; j++) {
        let a = (i * pi) / 2,
          g = place(Math.sin(a), j * 0.2, Math.cos(a), a)
        box(g, j % 2 ? M.dark : M.silver, 0, 0, 0, 1.989, 0.052, 0.025, 0)
      }
  }
}
export function sample(m) {
  const g = new T.Group(),
    mat = surface(m)
  mesh(g, geometry(hull(m), V(), m), mat)
  jacket(m, g)
  return g
}
function cellPool(m, ultra = false) {
  const shell = hull(m),
    seeds = [],
    out = [],
    r = m.size * 0.5
  // Slightly concentrate seeds near the top contact patch on brittle materials.
  const count = response(m).cells + (ultra ? 9 : 0)
  let seed = 9115 + m.i
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let tries = 0; seeds.length < count && tries < 4000; tries++) {
    const v = V(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1)
    if (m.kind === 'glass') v.y *= 0.42
    else if (seeds.length < 6 && ['Block', 'Case', 'Layers', 'Hex', 'Cylinder'].includes(m.shape))
      v.set(v.x * 0.49, 0.78 + v.y * 0.17, v.z * 0.46)

    if (shell.every((f) => f.n.dot(v) < f.n.dot(f.p[0])) && seeds.every((a) => a.distanceTo(v) > 0.177))
      seeds.push(v)
  }
  for (const a of seeds) {
    let faces = shell
    const others = seeds
      .filter((b) => b !== a)
      .sort((b, c) => a.distanceToSquared(b) - a.distanceToSquared(c))
    for (const b of others) {
      const n = b.clone().sub(a).normalize()
      faces = clip(faces, n, (n.dot(a) + n.dot(b)) * 0.5, true)
    }
    const pts = faces.flatMap((f) => f.p),
      center = average(pts)
    const geom = geometry(faces, center, m)
    let volume = 0
    for (const f of faces)
      for (let k = 1; k + 1 < f.p.length; k++) {
        const a = f.p[0].clone().sub(center),
          b = f.p[k].clone().sub(center),
          d = f.p[k + 1].clone().sub(center)
        volume += (Math.abs(a.dot(b.cross(d))) * r ** 3) / 6
      }
    const exterior = faces.filter((f) => !f.inside).length
    out.push({
      geom,
      volume: Math.max(volume, 0.00001),
      exterior,
      collect: center.z > 0.22 && center.x > -0.61 && center.y < 0.46 && rand() < 0.49,
      stress: 0,
      gone: false,
      neighbors: [],
      origin: center.multiplyScalar(r),
      v: V(),
      w: V(),
      dir: center.clone().normalize(),
      spin: rand() - 0.5,
      threshold: rand() * 0.65 + 0.08,
      base: r,
      radius: Math.min(0.234, Math.max(0.052, (center.y / r - Math.min(...pts.map((p) => p.y))) * r)),
    })
  }
  // Local stress is transmitted along a short list of neighbouring cells.
  for (const q of out)
    q.neighbors = out
      .filter((c) => c !== q)
      .sort((a, b) => a.origin.distanceToSquared(q.origin) - b.origin.distanceToSquared(q.origin))
      .slice(0, 4)
  return out
}
const clamp = (x) => Math.max(0, Math.min(1, x))
const smooth = (x) => x * x * (3 - 2 * x)
export class Target {
  constructor(scene) {
    this.root = group(scene)
    this.root.rotation.y = 0.56
    this.debris = new Debris(scene)
    this.network = faults()
    this.origin = V(0, 1, 0)
    this.clock = this.time = this.lift = this.wait = this.failure = 0
    this.variant = -1
    this.cycle = 0
  }
  change(m, ultra = false, force = false) {
    if (!force && this.m === m && this.ultra === ultra) return
    this.ultra = ultra
    this.root.clear()
    this.shell?.geometry.dispose()
    this.cells?.forEach((q) => {
      this.debris.remove(q)
      q.geom.dispose()
    })
    this.mat?.dispose()
    this.m = m
    this.mat = surface(m)
    this.look = null
    this.profile = response(m)
    scars(this)
    this.shell = mesh(this.root, geometry(hull(m), V(), m), this.mat)
    this.shell.scale.setScalar(m.size / 2)
    this.cells = cellPool(m, ultra)
    this.height = this.width = m.size
    this.age = 2
    this.failure = this.wait = this.lift = 0
    for (const q of this.cells) {
      q.o = mesh(this.root, q.geom, this.mat)
      q.center = q.origin.clone().divideScalar(m.size / 2)
      q.parts = group(this.root)
      this.debris.register(q, this.mat)
    }
    jacket(m, this.root, this.cells)
    this.root.position.y = m.size / 2 + 0.05
    this.reset()
  }
  reset() {
    this.cycle++
    this.peak = this.kick = this.flash = this.hotCut = this.cold = this.strikes = 0
    this.dropped = 0
    this.strain.set(0, 0, 0, 0)
    for (const q of this.cells) {
      if (q.parts.parent !== this.root) this.root.add(q.parts)
      q.gone = false
      q.stress = 0
      q.loose = 0
    }
    for (const d of this.uniforms.dents.value) d.set(0, 0, 0, 0)
    this.origin.set(0, 1, 0)
  }
  react(e) {
    if (this.wait || this.lift < -0.01) return false
    const tool = e.i
    if (e.point) {
      this.origin
        .copy(e.point)
        .sub(this.root.position)
        .applyAxisAngle(V(0, 1, 0), -this.root.rotation.y)
      this.origin.x *= 2 / this.width
      this.origin.z *= 2 / this.width
      this.origin.y = ((this.origin.y + this.m.size / 2) * 2) / this.height - 1
      this.origin.clampScalar(-1, 1)
    } else this.origin.set(0, 1, 0)
    const slot = [3, 12, 16, 7].includes(tool)
      ? 1
      : [4, 13, 14].includes(tool)
        ? 2
        : tool === 0 || tool === 2
          ? 0
          : 3
    const imprint = this.uniforms.dents.value[slot]
    imprint.set(...this.origin.toArray(), Math.min(1, imprint.w + 0.45 + (e.critical ? 0.38 : 0)))
    if (tool === 7 || tool === 12) this.hotCut = 1
    if (tool === 14) this.cold = 1.86
    this.kick = Math.max(
      this.kick,
      e.count || e.critical ? 1 : [0, 1, 2, 6, 15].includes(tool) ? 0.74 : 0.24,
    )
    this.flash = this.kick
    this.strikes++
    if (slot === 1) this.strain.y = imprint.w
    if (slot === 2) this.strain.z = imprint.w
    for (const q of this.cells) {
      const dist = q.center.distanceToSquared(this.origin)
      const pressure = ((0.08 + 0.43 * this.kick) * Math.exp(-2.2 * dist)) / this.m.hard
      q.stress = clamp(q.stress + pressure)
      for (const b of q.neighbors) b.stress = clamp(b.stress + 0.104 * pressure)
    }
    if (!e.count) return false
    this.finisher = tool
    this.wait = this.period = this.fast ? 0.52 : 0.63
    this.age = 0
    for (const q of this.cells) {
      const dist = q.center.distanceTo(this.origin)
      q.delay = 0.041 + 0.052 * dist + 0.082 * q.threshold + (q.center.y < -0.31 ? 0.046 : 0)
      if (this.m.inner && !q.exterior) q.delay += 0.088
    }
    return true
  }
  step(dt, damage, press, reduced) {
    this.age += dt
    this.time += dt
    this.kick *= Math.exp(-dt * 12)
    this.flash *= Math.exp(-dt * 8)
    this.hotCut *= Math.exp(-dt * 4)
    this.cold = Math.max(0, this.cold - dt)
    const m = this.m,
      r = m.size / 2
    if (this.look !== this.variant || !!this.cold !== this.wasCold) {
      this.look = this.variant
      this.wasCold = !!this.cold
      this.profile = response(m, this.variant, this.wasCold)
    }
    const f = this.profile
    this.debris.tick(dt, this.quality, this.heat || 0)
    if (this.wait > 0) {
      this.wait = Math.max(0, this.wait - dt)
      this.failure = 1 - this.wait / this.period
      if (!this.wait) {
        this.reset()
        this.age = 0
        this.lift = -1
        this.failure = 0
      }
    } else if (this.lift < 0) this.lift = smooth(clamp(this.age / (this.fast ? 0.32 : 0.46))) - 1
    const releasing = this.wait > 0
    if (!this.strikes && damage > 0.04 && this.lift === 0) {
      this.uniforms.dents.value[0].set(0, 1, 0, Math.min(1, 0.5 + damage))
    }
    this.peak = Math.max(this.peak, clamp(this.lift < 0 ? 0 : damage))
    const strain = releasing ? Math.max(this.peak, smooth(clamp(this.age / 0.102))) : this.peak
    this.strain.w = strain
    appearance(this, this.variant, this.time)
    const dent = (0.012 + 0.164 * f.plastic ** 1.65) * strain
    const compression =
      1 -
      dent -
      press * (0.088 + 0.204 * f.plastic) -
      this.kick * (reduced ? 0.009 : 0.029 + 0.046 * f.plastic)
    const bulge = 1 + (0.54 * f.plastic + 0.09) * (1 - compression)
    this.height = m.size * compression
    this.width = m.size * bulge
    this.root.position.y = 0.05 + r + this.lift * m.size
    this.shell.visible = !releasing && strain < (f.glass ? 0.08 : 0.135)
    this.shell.position.y = r * (compression - 1)
    this.shell.scale.set(r * bulge, r * compression, r * bulge)
    for (const q of this.cells) {
      const o = q.o
      if (q.gone) {
        o.visible = false
        continue
      }
      const weak = q.threshold * 0.59 + 0.17 * (1 - f.brittle) - q.stress * 0.142
      const split = clamp((strain - weak) * 1.13 + 0.14 * strain)
      const gap =
        split ** 1.68 * (0.083 + 0.044 * f.brittle) * (1 + 0.38 * this.kick) * (releasing ? 1.52 : 1)
      const bend = q.spin * split * split * (0.34 + 0.31 * f.plastic)
      o.visible = !this.shell.visible && !(this.variant === 7 && !q.exterior)
      const scale = r * (1 - 0.064 * split)
      o.scale.set(scale * bulge, scale * compression, scale * bulge)
      o.position.copy(q.origin).multiplyScalar(bulge).addScaledVector(q.dir, gap)
      o.position.y = (q.origin.y + r) * compression - r + gap * Math.max(0, q.dir.y) * 0.52
      o.rotation.set(bend, bend * 0.61, -bend * 0.74)
      if (q.parts.children.length) {
        q.parts.visible = true
        q.parts.position.copy(o.position)
        q.parts.quaternion.copy(o.quaternion)
        q.parts.scale.copy(o.scale)
      }
      const peel = !!m.inner && q.exterior > 0 && q.center.y > -0.6
      const limit = peel ? 9 : f.brittle > 0.6 ? 5 : 3
      const score = 0.52 + 0.53 * q.threshold + 0.14 * (1 - f.brittle) - 0.13 * q.stress - (peel ? 0.17 : 0)
      const early =
        !releasing &&
        this.dropped < limit &&
        strain > score &&
        q.exterior &&
        q.center.y > -0.53 &&
        (peel || q.exterior > 1 || q.stress > 0.45)
      if ((releasing && this.age >= q.delay) || early) {
        this.debris.release(q, m, f, early ? 0 : this.finisher, early)
        if (early) this.dropped++
      }
    }
  }
}
