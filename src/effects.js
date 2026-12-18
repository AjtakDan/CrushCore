import { response } from './response.js'
import * as T from 'three'
import { V, M, group, glow, mesh, rim, cyl } from './metal.js'
const random = Math.random
const count = 850,
  chips = 120
export class Effects {
  constructor(scene, bin, light) {
    this.light = light
    this.sparks = []
    this.debris = []
    this.dust = []
    this.it = 0
    this.j = 0
    this.h = 0
    const g = new T.BufferGeometry()
    this.pos = new T.BufferAttribute(new Float32Array(count * 6), 3).setUsage(T.DynamicDrawUsage)
    this.col = this.pos.clone()
    g.setAttribute('position', this.pos)
    g.setAttribute('color', this.col)
    const streaks = new T.LineSegments(
      g,
      new T.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    )
    streaks.frustumCulled = false
    scene.add(streaks)
    this.lines = streaks
    // Reuse the hot ends of the line buffer for small light cores. The
    // per-vertex gradient reduces the opposite end to a very faint ember.
    const tips = new T.Points(
      g,
      new T.PointsMaterial({
        map: M.halo,
        vertexColors: true,
        transparent: true,
        opacity: 0.81,
        size: 0.052,
        blending: T.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    )
    tips.frustumCulled = false
    scene.add(tips)
    this.tips = tips
    const shard = new T.DodecahedronGeometry(1, 0)
    shard.scale(0.81, 0.46, 1.14)
    this.shards = new T.InstancedMesh(
      shard,
      new T.MeshStandardMaterial({ metalness: 0.78, roughness: 0.36, flatShading: true, map: M.scratch }),
      chips,
    )
    this.shards.frustumCulled = false
    scene.add(this.shards)
    this.obj = new T.Object3D()
    this.t = 0
    this.pile = new T.InstancedMesh(shard, this.shards.material.clone(), 45)
    this.tint = new T.Color()
    this.pile.frustumCulled = false
    bin.add(this.pile)
    for (let i = 0; i < 45; i++) {
      this.obj.position.set(random() * 1.55 - 0.775, 0.363 + random() * 0.177, (random() - 0.5) * 0.566)
      this.obj.rotation.set(random() * 4, random() * 4, random() * 4)
      this.obj.scale.setScalar(0.068 + random() * 0.097)
      this.obj.updateMatrix()
      this.pile.setMatrixAt(i, this.obj.matrix)
    }
    for (let i = 0; i < count; i++) this.sparks.push({ p: V(), v: V(), life: 0 })
    for (let i = 0; i < chips; i++) this.debris.push({ p: V(), v: V(), life: 0 })
    for (let i = 0; i < 27; i++) {
      const o = glow(scene, 0, 0, 0, 1, 1)
      delete o.userData.bloom
      o.visible = false
      o.material.blending = T.NormalBlending
      this.dust.push({ o, v: V(), life: 0 })
    }
    this.flare = glow(scene, 0, 0, 0, 1, 1)
    delete this.flare.userData.bloom
    this.flare.visible = false
    this.ripple = rim(scene, M.ice, 0, 0.7, 0, 1, 0.009)
    this.ripple.visible = false
    this.rippleLife = 0
  }
  mix(m, n) {
    this.m = m
    this.pile.material.color.setHex(m.color).multiplyScalar(0.69)
    this.pile.count = Math.min(45, n * 4)
  }
  burst(i, amount, settings, strong = false, point, secondary = false) {
    const m = this.m,
      f = response(m, this.variant, i === 14),
      stone = m.kind === 'stone',
      ice = f.glass || i === 9 || i === 10 || i === 17,
      saw = i === 3 || i === 12 || i === 16,
      drill = i === 4 || i === 13,
      p = point || V(0, m.size, 0),
      x = p.x,
      k = amount * settings.particles * (settings.reduced ? 0.32 : 1) * (this.budget || 1)
    // A broad striking face expels hot swarf at its perimeter. The
    // narrower cutters retain the exact intersection with the stock.
    const ram = (i === 0 || i === 2) && !secondary,
      rim = ram ? Math.min(m.size * 0.44, i === 2 ? 0.86 : 0.558) : 0
    if (!secondary && settings.flashes && amount >= 0.43 && (strong || this.light.intensity < 2.1)) {
      this.light.position.copy(p)
      this.light.position.y += 0.21
      this.light.position.z += 0.24 + rim
      this.light.color.set(ice ? 0x4abaff : 0xff660f)
      this.light.intensity = settings.reduced ? 0.6 : (strong ? 10 : 4.8) * amount * (stone ? 0.41 : 1)
      this.flare.position.copy(p)
      this.flare.position.z += 0.103 + rim
      this.flare.visible = true
      this.flare.material.color.set(ice ? 0x64edff : 0xff7110)
    }
    if (
      settings.effects &&
      !settings.reduced &&
      (i === 9 || i === 17 || i === 11 || (strong && this.variant === 5))
    )
      this.rippleLife = 0.54
    for (
      let a = 0;
      a <
      Math.floor(
        (strong ? 186 : secondary ? 14 : ram ? 182 : saw || drill ? 188 : 75) *
          k *
          (i === 7 ? 1.19 : f.sparks) *
          (saw ? 1.36 : 1),
      );
      a++
    ) {
      const s = this.sparks[this.it++ % count]
      s.p.copy(p)
      // A tooth ejects hot metal all through its cutting stroke. Stagger
      // ejection without any timers, allocations or extra sound triggers.
      s.delay = strong || secondary ? 0 : (saw || drill ? 0.116 : ram ? 0.039 : 0) * random() ** 1.5
      s.cutting = saw || drill
      const azimuth = (random() - 0.5) * Math.PI * 2
      s.p.x += Math.sin(azimuth) * rim + random() * 0.11 - 0.055
      s.p.z += Math.cos(azimuth) * rim + random() * 0.093
      s.v
        .set(random() - 0.5, random() * 0.67 - 0.208, random() - 0.42)
        .normalize()
        .multiplyScalar(2.1 + random() * 9.5)
      if (ram) {
        const speed = 2.4 + random() * 6.42
        s.v.set(Math.sin(azimuth) * speed, random() * 5.25 - 0.38, Math.cos(azimuth) * speed + 0.85)
      }
      if (saw || drill) {
        s.v.x = Math.sign(x) * (1.7 + random() * 5)
        if (saw) {
          s.v.y = -1 - random() * 6
          s.v.z = 3.8 + random() * 4.3
        } else {
          s.v.z = random() * 5 - 0.46
          s.v.y *= 1.14
        }
      }
      s.life = 0.088 + random() * 0.294
      if (i === 5 || i === 17) s.v.multiplyScalar(-0.5)
      s.ice = ice
      s.hot = i === 7 || m.kind === 'hot'
      if (ice) s.life *= 0.6
    }
    for (let a = 0; a < Math.floor(k * (strong ? 27 : secondary ? 10 : 5) * (1 + 0.75 * f.brittle)); a++) {
      const s = this.debris[this.j++ % chips]
      s.p.copy(p)
      s.p.z += rim * (random() - 0.1)
      s.v.set((random() - 0.5) * 5, random() * 4, (random() - 0.32) * 4)
      if (saw) {
        s.v.y = -1 - random() * 2.9
        s.v.z += 1.2
      }
      if (drill) {
        s.v.x += 2.45
        s.v.y *= 0.41
      }
      if (i === 5 || i === 17) s.v.multiplyScalar(-0.64)
      if (secondary) s.v.multiplyScalar(0.63)
      s.glass = f.glass
      s.hot = m.kind === 'hot' || i === 7
      s.curl = m.metal && (saw || drill)
      s.bounce = f.bounce
      s.color = f.ice
        ? 0xafdeff
        : this.variant === 4
          ? 0xffbe24
          : this.variant === 3
            ? 0xcbf9fa
            : m.inner && secondary
              ? m.inner
              : m.color
      s.life = 0.66 + random() * 0.96
      s.size = (0.017 + random() ** 2 * 0.078) * (stone ? 1.42 : 1)
    }
    for (let a = 0; a < Math.floor(k * f.dust * (secondary ? 4 : strong ? 15 : 7)); a++) {
      const s = this.dust[this.h++ % 27]
      s.o.position.copy(p)
      s.o.position.z += rim * 0.93
      s.o.visible = true
      s.life = 0.775
      s.o.material.color.set(f.ice ? 0xcdeaff : stone ? m.color : 0xffcca1)
      s.v.set((random() - 0.5) * 3, random() * 1.32, random())
    }
  }
  step(dt, settings, clearance = false) {
    this.t += dt * (1 + (this.heat || 0) * 0.81)
    for (let j = 0; j < this.pile.count; j++) {
      let f = (this.t * 0.139 + j * 0.618) % 1
      this.obj.position.set(
        -0.81 + 1.446 * f,
        0.41 + 0.089 * Math.sin(j * 16) - 0.29 * f ** 8,
        0.32 * Math.sin(j * 5),
      )
      this.obj.rotation.set(j, this.t * 0.62 + j, j * 2)
      this.obj.scale.setScalar((0.092 + 0.048 * Math.sin(j * 23)) * Math.min(1, f * 12, (1 - f) * 9))
      this.obj.updateMatrix()
      this.pile.setMatrixAt(j, this.obj.matrix)
    }
    this.pile.instanceMatrix.needsUpdate = true
    const L = this.light
    L.intensity *= Math.exp(-dt * 13)
    this.flare.material.opacity = Math.min(1, L.intensity * 0.64) * settings.bloom
    this.flare.scale.set(1.43, 0.73, 1)
    this.ripple.visible = this.rippleLife > 0
    if (this.rippleLife > 0) {
      this.ripple.scale.setScalar(0.24 + (0.54 - this.rippleLife) * 4)
      this.rippleLife -= dt
    }
    let l = 0
    for (const s of this.sparks) {
      if (s.life <= 0) continue
      if (s.delay > 0) {
        if (s.cutting && clearance) {
          s.life = 0
          continue
        }
        s.delay -= dt
        if (s.delay > 0) continue
      }
      s.life -= dt
      s.v.y -= dt * 9.8
      s.p.addScaledVector(s.v, dt)
      if (s.p.y < 0.03) {
        s.v.y = Math.abs(s.v.y) * 0.45
        s.p.y = 0.03
      }
      const { p, v, ice } = s,
        a = Math.max(0, Math.min(1, s.life * 7)),
        k = (ice ? 0.012 : s.cutting ? 0.036 : 0.031) * a
      this.pos.setXYZ(l, p.x, p.y, p.z)
      this.pos.setXYZ(l + 1, p.x - v.x * k, p.y - v.y * k, p.z - v.z * k)
      this.col.setXYZ(
        l,
        ice ? 0.54 * a : 2.9 * a,
        ice ? 1.7 * a : (s.hot ? 0.69 : 1.55) * a,
        ice ? 2.8 * a : 0.42 * a,
      )
      this.col.setXYZ(l + 1, ice ? 0 : 0.91 * a, ice ? 0.46 * a : 0.089 * a, ice ? 1.31 * a : 0)
      l += 2
    }
    this.pos.needsUpdate = this.col.needsUpdate = true
    this.lines.geometry.setDrawRange(0, l)
    this.tips.visible =
      l > 0 && settings.effects && !settings.reduced && this.budget > 0.6 && settings.bloom > 0
    this.tips.material.opacity = 0.86 * settings.bloom
    let n = 0
    for (const s of this.debris) {
      if (s.life <= 0) continue
      s.life -= dt
      s.v.y -= dt * 13
      s.p.addScaledVector(s.v, dt)
      if (s.p.y < s.size && s.p.length() < 2.26) {
        s.p.y = s.size
        s.v.y = Math.abs(s.v.y) * s.bounce
        s.v.x *= 0.8
        s.v.z *= 0.8
      }
      if (s.p.y < -0.42 && Math.abs(s.p.x - 1.42) < 0.78 && Math.abs(s.p.z - 2.52) < 0.34) {
        s.p.y = Math.max(-0.64, s.p.y)
        s.v.set(1.21, Math.abs(s.v.y) * 0.17, -0.37)
      } else if (s.life < 0.71 && s.p.y < 0.14) {
        s.v.x += s.p.x * dt * 14
        s.v.z += s.p.z * dt * 14
      }
      this.obj.position.copy(s.p)
      this.obj.rotation.set(s.p.z * 4, s.p.x * 4, s.p.y * 3)
      this.obj.scale.setScalar(s.size * Math.max(0, Math.min(1, s.life * 6)))
      if (s.hot) this.obj.scale.y *= 1 + Math.abs(s.v.y) * 0.45
      if (s.glass) {
        this.obj.scale.z *= 1.83
        this.obj.scale.y *= 0.29
      }
      if (s.curl) {
        this.obj.scale.z *= 1.83
        this.obj.scale.x *= 0.35
        this.obj.rotation.y += s.life * 19
      }
      this.shards.setColorAt(n, this.tint.setHex(s.color).multiplyScalar(s.hot ? 1 + s.life * 2 : 1.12))
      this.obj.updateMatrix()
      this.shards.setMatrixAt(n++, this.obj.matrix)
    }
    this.shards.count = n
    this.active = n + l / 2
    if (this.shards.instanceColor) this.shards.instanceColor.needsUpdate = true
    this.shards.instanceMatrix.needsUpdate = true
    for (const s of this.dust)
      if (s.life > 0) {
        s.life -= dt
        s.o.position.addScaledVector(s.v, dt)
        s.o.material.opacity = s.life * 0.45
        s.o.scale.setScalar(2 - 2 * s.life)
        s.o.visible = s.life > 0
      }
  }
}
