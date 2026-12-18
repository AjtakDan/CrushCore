import * as T from 'three'
import { V } from './metal.js'
const clamp = T.MathUtils.clamp
// azimuth, elevation, magnification, point of interest, optional tool requirement
const shots = [
  ['Classic', 0, 0.165, 1, 0, 0.66, 0],
  ['Hammer', -0.19, 0.083, 1.32, 0, 1.36, 0],
  ['Material', 0.23, 0.26, 1.64, 0, 0.85, 0],
  ['Saw', -0.18, 0.25, 1.65, -0.81, 0.83, 0.26, 3],
  ['Press', 0.16, 0.145, 1.39, 0, 1.63, 0, 2],
  ['Collection', 0.26, 0.42, 1.4, 0.51, 0.23, 1.06],
  ['Overview', 0.31, 0.34, 0.86, 0, 0.83, 0],
  ['Surface', -0.25, 0.29, 1.83, -0.06, 0.81, 0.21],
  ['Drill', 0.17, 0.23, 1.69, 0.75, 0.73, 0.19, 4],
  ['Conveyor', -0.14, 0.48, 1.25, 1.19, 0.04, 1.03],
  ['Recycling', 0.16, 0.36, 1.53, 1.1, -0.28, 1.98],
  ['Tooling', -0.34, 0.24, 1.13, -0.39, 1.06, 0.21],
  ['Rare stock', 0.39, 0.31, 1.59, 0, 0.88, 0],
  ['Heavy target', -0.27, 0.18, 1.39, 0, 1, 0],
]
export const shotNames = shots.map((s) => s[0])
export class View {
  constructor() {
    this.camera = new T.PerspectiveCamera(31, 1, 0.08, 40)
    this.az = this.a = 0
    this.el = this.e = 0.165
    this.zoom = this.z = 1
    this.shock = this.swoop = 0
    this.orbit = false
  }
  cue(id) {
    if (!this.direct || this.manual != null || this.timer === Infinity || id === this.lastShot) return
    if (id === 5 && (this.timer > 2 || this.pending != null || this.interrupted)) return
    this.pending = id
    if (id !== 5) this.timer = Math.min(2.4, this.timer)
  }
  director(on) {
    this.direct = on
    this.reset()
    this.manual = null
    this.lastShot = -1
    this.timer = 0
    this.index = 0
    this.pending = null
    this.focus = V()
  }
  drag(dx, dy) {
    this.orbit = false
    this.az -= dx * 0.005
    this.el = clamp(this.el + dy * 0.004, 0.073, 0.96)
  }
  wheel(value) {
    this.zoom = clamp(this.zoom * Math.exp(-value * 0.00092), 0.78, 1.91)
  }
  reset() {
    this.az = 0
    this.el = 0.165
    this.zoom = 1
    this.orbit = false
    this.a %= 2 * Math.PI
    if (Math.abs(this.a) > Math.PI) this.a -= Math.sign(this.a) * 2 * Math.PI
  }
  next() {
    this.manual = ((this.lastShot ?? -1) + 1) % shots.length
    this.timer = 0
  }
  step(dt, settings) {
    const fixed = settings.director === 'Fixed' || settings.director === 'Static' || settings.reduced
    const speed = settings.director === 'Slow' ? 0.74 : 1.41
    if (this.direct) {
      this.timer -= dt
      const avoidCut = this.damage > 0.76 || this.loading
      if (
        !this.dest ||
        this.lastShot < 0 ||
        (this.timer <= 0 && (!avoidCut || this.manual != null || this.timer < -4))
      ) {
        let i =
          this.manual ??
          (fixed
            ? settings.angle
            : this.special
              ? 13
              : (this.pending ?? [2, 0, 3, 7, 1, 5, 4, 6, 8, 11, 9, 10][this.index++ % 12]))
        if (shots[i][7] && !this.levels[shots[i][7]] && !fixed && this.manual == null)
          i = this.damage > 0.3 ? 7 : 0
        if (settings.director === 'Static' && this.manual == null) i = 0
        this.pending = null
        const [, az, el, z, ...aim] = shots[i]
        this.az = az
        this.el = el
        this.zoom = z
        this.dest = V(...aim.slice(0, 3))
        this.lastShot = i
        this.timer = this.manual != null || fixed ? Infinity : settings.director === 'Slow' ? 13 : 8.5
      }
      this.focus.lerp(this.dest, settings.reduced ? 1 : 1 - Math.exp(-dt * speed))
    }
    if (this.orbit) this.az += dt * 0.106
    const t = 1 - Math.exp(-dt * (this.direct ? (settings.reduced ? 1000 : speed) : 10))
    this.a += (this.az - this.a) * t
    this.e += (this.el - this.e) * t
    this.z += (this.zoom - this.z) * t
    this.shock *= Math.exp(-dt * 17)
    this.swoop = Math.max(0, this.swoop - dt)
    const k =
      settings.reduced || (this.direct && settings.director === 'Static') ? 0 : this.shock * settings.shake
    const pan = settings.reduced ? 0 : Math.sin(this.swoop * Math.PI) ** 2
    const c = this.camera,
      d =
        (10.14 /
          (this.z *
            (1 +
              (settings.reduced
                ? 0
                : this.heat * (this.direct && settings.director !== 'Static' ? 0.054 : 0))))) *
        Math.max(1, 1.1 / c.aspect) *
        (1 + 0.059 * pan),
      a = this.a + 0.087 * pan,
      e = this.e + pan * 0.059
    c.near = Math.max(0.08, d - 4.45)
    c.updateProjectionMatrix()
    const aim = V(0, 0.663 + (this.z - 1) * 0.17, 0)
    if (this.direct) aim.copy(this.focus)
    c.position
      .set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e))
      .multiplyScalar(d)
      .add(aim)
    aim.y += k * (Math.random() - 0.5) * 0.084
    aim.x += k * (Math.random() - 0.5) * 0.067
    c.lookAt(aim)
  }
}
