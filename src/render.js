import { Extraction } from './rebuild.js'
import { boost, variants } from './production.js'
import { machines } from './config.js'
import { Line } from './factory.js'
import { glow } from './metal.js'
import * as T from 'three'
import { M, V, finish, mesh, group, texture } from './metal.js'
import { Optics } from './optics.js'
import { model } from './machines.js'
import { lighting, workshop } from './workshop.js'
import { materials } from './materials.js'
import { View } from './camera.js'
import { Rigs } from './animation.js'
import { Effects } from './effects.js'
import { sample, Target } from './fracture.js'
const quality = ['BATTERY', 'BALANCED', 'HIGH', 'ULTRA']
export const punch = (s) => (s.intensity === 'Subtle' ? 0.58 : s.intensity === 'Cinematic' ? 1.32 : 1)
export class Renderer {
  async init(canvas, s) {
    this.canvas = canvas
    this.batch = 1
    this.processed = 0
    this.s = s
    this.t = 0
    this.view = new View()
    const ren = (this.ren = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    }))
    ren.toneMapping = T.ACESFilmicToneMapping
    ren.toneMappingExposure = 1.12
    ren.outputColorSpace = T.SRGBColorSpace
    ren.shadowMap.type = T.PCFSoftShadowMap
    await finish()
    const scene = (this.scene = new T.Scene())
    scene.background = new T.Color(0x272627)
    scene.fog = new T.Fog(0x272426, 10.87, 22.9)
    this.lights = lighting(scene, ren)
    this.icons = this.thumbs()
    if (ren.extensions.has('EXT_color_buffer_float')) this.optics = new Optics()
    this.room = workshop(scene)
    this.line = new Line(scene, this.room.bin)
    this.rigs = new Rigs(scene)
    this.target = new Target(scene)
    this.fx = new Effects(scene, this.room.bin, this.lights.flash)
    const shadow = mesh(
      scene,
      new T.PlaneGeometry(3.2, 3.2),
      new T.MeshBasicMaterial({
        map: M.halo,
        color: 0x000000,
        transparent: true,
        opacity: 0.94,
        depthWrite: false,
      }),
      0,
      0.054,
      0,
    )
    shadow.rotation.x = -Math.PI / 2
    this.target.debris.onSplit = (p, b) => this.fx.burst(b.tool, 0.69, this.s.settings, false, p, true)
    ren.info.autoReset = false
    this.sync(s, false)
    this.autoQuality = 3
    this.configure()
    this.resize = new ResizeObserver(() => this.fit())
    this.resize.observe(canvas)
    this.fpsTime = 0
    this.frames = 0
    this.fps = 0
    return this
  }
  thumbs() {
    const renderer = this.ren,
      scene = new T.Scene(),
      camera = new T.OrthographicCamera(-1.18, 1.18, 1, -1, 0.01, 55)
    scene.environment = this.scene.environment
    scene.environmentIntensity = 1.48
    const key = new T.DirectionalLight(0xffeddb, 3.4),
      fill = new T.DirectionalLight(0xe4f3ff, 3.4)
    key.position.set(-3, 6, 3)
    fill.position.set(1, 3, -2)
    scene.add(key, fill, new T.AmbientLight(0xffffff, 0.53))
    renderer.setSize(236, 200, false)
    const urls = []
    for (let i = 0; i < machines.length + materials.length; i++) {
      const m = i < machines.length ? model(i).g : sample(materials[i - machines.length])
      if (i === 2) m.children.find((o) => o.userData.mobile).position.y = -0.67
      const a = i === 4 || i === 13 ? 0.74 : i >= machines.length ? 0.61 : i === 1 ? 0.176 : -0.46
      m.rotation.set(i === 17 || i === 11 ? 0.49 : 0.25, a, 0, 'XYZ')
      const b = new T.Box3().setFromObject(m),
        size = b.getSize(V()),
        center = b.getCenter(V())
      camera.zoom = Math.min(2.28 / size.x, 1.94 / size.y)
      camera.updateProjectionMatrix()
      camera.position.copy(center)
      camera.position.z += 10
      scene.add(m)
      renderer.render(scene, camera)
      urls.push(renderer.domElement.toDataURL())
      scene.remove(m)
      m.traverse((o) => {
        if (o.isInstancedMesh) o.dispose()
        if (o.isMesh) o.geometry.dispose()
        if (o.isSprite) o.material.dispose()
      })
      if (i >= machines.length) m.children[0].material.dispose()
    }
    return urls
  }
  extract(count) {
    this.extraction ??= new Extraction(this.scene)
    this.extraction.play(this, count)
  }
  sync(s, live = true) {
    if (!live || this.target.m !== materials[s.material]) this.extraction?.stop(this)
    if (!live || this.s !== s || this.target.m !== materials[s.material]) {
      this.processed = 0
      this.batch = 1
      this.displayDamage = s.damage / materials[s.material].hp
      this.secondary = 0
      this.rigs.finish = null
      for (const u of this.rigs.units)
        if (u) {
          u.pending = null
          u.last = -2
          if (u.ray) u.ray.visible = false
        }
    }
    const replaced = this.s !== s
    this.s = s
    this.target.change(materials[s.material], s.settings.quality === 'ULTRA', replaced)
    if (replaced || !live) {
      this.target.reset()
      this.target.wait = this.target.lift = 0
      this.target.age = 2
      this.secondary = 0
      this.processed = 0
      this.displayDamage = s.damage / materials[s.material].hp
    }
    this.rigs.install(s.levels, live)
    this.fx.mix(materials[s.material], s.stats.broken)
    this.lights.field.intensity = s.levels[7] ? 4 + Number(s.levels[11] > 0) * 5 : 0
    this.glows = []
    this.scene.traverse((o) => {
      if (o.userData.bloom) this.glows.push(o)
    })
    this.bloom()
  }
  bloom() {
    for (const o of this.glows) o.material.opacity = o.userData.bloom * this.s.settings.bloom
  }
  configure() {
    const o = this.s.settings,
      q = o.quality
    const base = o.battery ? 0 : q === 'CUSTOM' ? (o.optics ? 2 : 1) : quality.indexOf(q)
    const i = o.adaptive ? Math.min(base, this.autoQuality) : base
    if (this.target.ultra !== (q === 'ULTRA')) this.target.change(this.target.m, q === 'ULTRA')
    this.useOptics = i >= 2 && o.effects && !!this.optics
    this.fx.budget = [0.48, 0.84, 1, 1.24][i]
    this.target.quality = i
    this.quality = i
    this.bloom()
    this.ren.shadowMap.enabled = i !== 0 && (q !== 'CUSTOM' || o.shadows)
    const shadow = this.lights.key.shadow,
      size = [512, 1024, 1536, 2048][i]
    if (shadow.mapSize.x !== size) {
      shadow.map?.dispose()
      shadow.map = null
      shadow.mapSize.set(size, size)
    }
    this.fit()
  }
  fit() {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight,
      c = this.view.camera
    c.aspect = w / h
    c.updateProjectionMatrix()
    this.ren.setPixelRatio(
      this.s.settings.quality === 'CUSTOM' && !this.s.settings.battery
        ? Math.min(2, window.devicePixelRatio) * this.s.settings.resolution
        : Math.min(
            window.devicePixelRatio * [0.84, 1, 1, 1][this.quality],
            [0.84, 1.08, 1.38, 2][this.quality],
          ),
    )
    this.ren.setSize(w, h, false)
  }
  // At high production one visible block represents a batch of real objects.
  // Each hit advances it by its actual count; all payments stay per-object.
  batchSize(dps) {
    const speed = dps / materials[this.s.material].hp
    const type = this.s.rare.type
    const thermal = this.s.tech[12] && (type === 1 || type === 2)
    const effective = speed * boost(this.s) * (variants[type]?.[2] ?? 1) * (thermal ? 1.18 : 1)
    const size = effective > 0.59 ? Math.ceil(effective * 2.15) : 1
    if (size !== this.batch) {
      this.batch = size
      this.processed = 0
      this.displayDamage = this.s.damage / materials[this.s.material].hp / size
    }
  }
  get progress() {
    return (this.processed + this.s.damage / materials[this.s.material].hp) / this.batch
  }
  hit(e) {
    this.processed += e.count
    const count = Math.floor(this.processed / this.batch)
    this.processed %= this.batch
    const active = this.rigs.hit(e.i, this.t, { ...e, count, progress: this.progress })
    if (active && !this.target.wait && this.target.lift === 0) this.onPrepare?.(e)
    return active
  }
  highlight(i) {
    this.rigs.focus?.(i, this.t)
    const u = this.rigs.units[i]
    if (!u) return
    if (!u.beacon) {
      u.beacon = glow(u.g, 0, i === 0 ? 0.45 : 0.54, 0.87, 2, 1.65, 0xff950f)
      delete u.beacon.userData.bloom
    }
    u.until = this.t + 0.69
  }
  contact(e) {
    const a = this.target
    if (a.wait || a.lift < -0.01) return false
    const big = a.react(e),
      o = this.s.settings,
      k = punch(o)
    const heavy = [0, 1, 2, 6, 15, 17].includes(e.i)
    const energy = (big ? 1.29 : e.critical ? 1.06 : heavy ? 0.73 : 0.45) * (1 + this.line.heat * 0.52) * k
    this.displayDamage = big ? 1 : Math.max(this.displayDamage || 0, e.progress || 0)
    if (big || heavy || e.critical) this.view.shock = (big ? 0.92 : e.critical ? 0.47 : 0.19) * k
    if (big) {
      this.secondary = 0.127
      this.finishPoint = e.point?.clone()
      this.finishTool = e.i
      this.view.cue(5)
      this.freeze = o.reduced || !o.hitstop ? 0 : 0.026 * k
    }
    this.fx.burst(e.i, energy, o, big, e.point)
    if (big) this.fx.mix(a.m, this.s.stats.broken)
    this.onImpact?.(e, big)
    return true
  }
  draw(delta) {
    const settings = this.s.settings,
      a = this.target
    let dt = Math.min(0.058, delta)
    if (this.freeze > 0) {
      this.freeze -= dt
      dt *= 0.23
    }
    const h = this.line.heat
    this.lights.field.color.setHex(this.s.rare.type === 5 ? 0xff2456 : 0x55dbff)
    a.variant = this.fx.variant = this.s.rare.type
    a.fast = this.s.levels[0] >= 10
    a.heat = this.fx.heat = h
    if (this.secondary > 0 && (this.secondary -= dt) <= 0)
      this.fx.burst(this.finishTool, 0.82, settings, false, this.finishPoint, true)
    const t = (this.t += dt * (1 + h * 0.47)),
      m = a.m
    if (this.extraction?.root.visible) this.extraction.step(this, dt)
    const press = this.rigs.step(t, dt, m, (e) => this.contact(e), h, a.lift || 0, a)
    if (a.wait) this.displayDamage = 0
    a.step(dt, this.displayDamage || 0, press, settings.reduced)
    this.rigs.follow?.(a)
    this.fx.step(dt, settings, this.rigs.closed || this.rigs.clearance > 0.01)
    this.line.step(dt, this.s, a, this.lights)
    this.room.animate(this.line.clock, this.s.found > 0)
    const view = this.view
    view.heat = h
    view.levels = this.s.levels
    view.damage = a.peak
    view.loading = !!(a.wait || a.lift)
    view.special = m.special
    if (this.optics)
      this.optics.shader.uniforms.heat.value = settings.reduced
        ? 0
        : h + (this.s.rare.type === 1 ? 0.49 : 0)
    const previousShot = view.lastShot
    view.step(dt, settings)
    if (view.direct && previousShot !== view.lastShot) {
      if (view.lastShot === 3) this.rigs.focus(3, this.t, 12)
      if (view.lastShot === 8) this.rigs.focus(4, this.t, 12)
    }
    this.ren.info.reset()
    if (this.useOptics) this.optics.draw(this.ren, this.scene, view.camera, settings.bloom)
    else this.ren.render(this.scene, view.camera)
    if (delta > 0 && delta < 0.25) {
      this.frames++
      this.fpsTime += delta
    }
    if (this.fpsTime >= 3) {
      this.fps = this.frames / this.fpsTime
      this.frames = this.fpsTime = 0
      const { render: r, memory: g } = this.ren.info
      this.metrics =
        Math.round(this.fps) +
        ' FPS · ' +
        (1000 / this.fps).toFixed(1) +
        ' ms · ' +
        r.calls +
        ' calls · ' +
        Math.round(r.triangles / 1000) +
        'k tris · ' +
        a.debris.active.length +
        ' fragments · ' +
        this.fx.active +
        ' particles · ' +
        Math.round((this.ren.getPixelRatio() / devicePixelRatio) * 100) +
        '% · ' +
        g.geometries +
        ' geo · ' +
        g.textures +
        ' tex'
      if (settings.adaptive && !settings.battery && this.fps < 51 && this.quality > 0) {
        if (!this.throttled) {
          this.fx.budget *= 0.65
          this.throttled = true
        } else {
          this.autoQuality = this.quality - 1
          this.configure()
        }
      }
    }
  }
}
