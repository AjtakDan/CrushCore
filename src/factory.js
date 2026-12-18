import { Chambers } from './chambers.js'
import { smooth } from './contact.js'
import {
  M,
  mobile,
  annulus,
  group,
  box,
  cyl,
  rim,
  hose,
  bake,
  lamp,
  radial,
  glow,
  rod,
  band,
  pi,
} from './metal.js'
import { facility } from './production.js'
export class Line {
  constructor(scene, bin) {
    this.chambers = new Chambers(scene)
    this.hotRing = group(scene)
    radial(this.hotRing, 16, (g) => {
      band(g, M.light, 2.315, -0.267, 0.046, -0.158, 0.316, 8)
      glow(g, 0, -0.26, 2.33, 0.81, 0.39, 0xff6405, 0.8)
    })
    bake(this.hotRing)
    this.clock = this.heat = 0
    const [gantry, heavy, control, lab] = (this.levels = Array.from({ length: 4 }, () => group(scene)))
    this.vents = []
    this.needles = []
    this.indicators = []
    this.arms = []
    this.steam = []
    for (const k of [-1, 1]) {
      const x = k * 2.94
      const dial = group(scene, k * 1.216, -0.436, 2.061)
      dial.rotation.y = k * 0.542
      cyl(dial, M.iron, 0, 0, 0, 0.196, 0.137, 32, 'z')
      cyl(dial, M.ceramic, 0, 0, 0.071, 0.156, 0.016, 32, 'z')
      rim(dial, M.chrome, 0, 0, 0.078, 0.164, 0.015, 'z', 28)
      for (let j = 0; j < 13; j++) {
        const tick = group(dial)
        tick.rotation.z = 2.28 - j * 0.38
        box(tick, j > 9 ? M.red : M.black, 0, 0.126, 0.082, 0.011, j % 3 === 0 ? 0.033 : 0.021, 0.009, 0)
      }
      const pointer = mobile(dial, 0, 0, 0.092)
      box(pointer, M.black, 0, 0.057, 0, 0.014, 0.146, 0.008, 0)
      cyl(pointer, M.red, 0, 0, 0.008, 0.022, 0.012, 12, 'z')
      this.needles.push(bake(pointer))
      bake(dial)
      const warning = group(scene, k * 1.75, -0.261, 1.635)
      warning.rotation.y = k * 0.81
      this.indicators.push(lampStrip(warning))
      box(gantry, M.iron, x, 1.3, -3.3, 0.46, 5.1, 0.55)
      box(gantry, M.yellow, x, 1.4, -3, 0.086, 4.2, 0.06)
      for (let y of [0.5, 2.4, 3.54]) {
        box(gantry, M.dark, x, y, -3.23, 0.7, 0.41, 0.76)
        lamp(gantry, x, y, -2.83, 0.48, 0.076)
      }
      rod(gantry, M.steel, [x, 2.7, -3.3], [0, 4.8, -3.3], 0.175)
      for (let j = 0; j < 3; j++)
        hose(
          heavy,
          [
            [x, 0.12, -2.97],
            [x * 0.86, 1.97, -2.8],
            [x * 0.77, 2.75, -2.46],
            [k * 1.14, 3.4 + j * 0.18, -1.23],
          ],
          0.084 + j * 0.011,
          j === 1 ? M.brass : M.rubber,
        )
      box(heavy, M.stripe, x, 1.89, -2.88, 0.59, 0.22, 0.07)
      const a = group(scene, x * 0.86, 2.36, -2.49)
      this.arms.push(a)
      cyl(a, M.yellow, 0, 0, 0, 0.26, 0.4, 24, 'z')
      rod(a, M.chrome, [0, 0, 0], [-k * 0.76, -0.38, 0.22], 0.11)
      box(a, M.dark, -k * 0.76, -0.42, 0.22, 0.45, 0.46, 0.39)
      lamp(a, -k * 0.76, -0.42, 0.43, 0.27, 0.09, true)
      for (let j = 0; j < 5; j++) lamp(control, x, 0.98 + 0.11 * j, -2.91, 0.37, 0.036, j > 1)
      for (let j = 0; j < 4; j++) cyl(lab, M.chrome, x * 0.68, 3.72, -2.62 + j * 0.09, 0.026, 1.49)
      for (let j = 0; j < 7; j++)
        rim(lab, j % 3 ? M.brass : M.ice, x * 0.68, 2.54 + j * 0.089, -2.48, 0.356, 0.036)
      const v = group(scene, k * 1.91, -0.44, 1.42)
      v.rotation.y = k * 0.95
      box(v, M.dark, 0, 0, 0, 0.45, 0.57, 0.17)
      lamp(v, 0, 0, 0.09, 0.36, 0.33)
      for (let j = -2; j <= 2; j++) this.vents.push(box(v, M.iron, 0, j * 0.103, 0.159, 0.44, 0.096, 0.06))
      for (let j = 0; j < 4; j++) {
        let o = glow(scene, k * 2, -0.4, 1.62, 0.9, 0.9, 0xc9d9e3, 0.2)
        delete o.userData.bloom
        this.steam.push(o)
      }
    }
    radial(
      heavy,
      10,
      (g) => {
        box(g, M.dark, 0, -0.96, 2.4, 0.58, 0.21, 0.122)
        box(g, M.stripe, 0, -0.96, 2.47, 0.489, 0.109, 0.024)
      },
      0.31,
    )
    const bed = group(scene)
    annulus(bed, M.black, 1.255, 1.213, 0, 0.03, 32)
    rim(bed, M.chrome, 0, 0.041, 0, 1.256, 0.022)
    this.pad = group(scene)
    cyl(this.pad, M.steel, 0, 0.029, 0, 1.18, 0.042, 80)
    rim(this.pad, M.orange, 0, 0.048, 0, 1.165, 0.012)
    for (const r of [0.934, 0.96, 1.11]) rim(this.pad, M.iron, 0, 0.049, 0, r, 0.005)
    annulus(this.pad, M.dark, 1.178, 0.851, -0.176, 0.181, 32)
    rim(this.pad, M.steel, 0, -0.123, 0, 1.174, 0.012)
    this.locks = []
    radial(bed, 8, (g) => box(g, M.iron, 0, 0.033, 1.31, 0.21, 0.065, 0.245))
    for (let j = 0; j < 8; j++) {
      let g = group(scene)
      g.rotation.y = (j * pi) / 4
      this.locks.push(box(g, M.yellow, 0, 0.076, 1.26, 0.152, 0.066, 0.136))
    }
    this.roll = []
    this.feed = group(bin, -0.204, 0.274, 0)
    box(this.feed, M.rubber, 0, 0, 0, 1.333, 0.046, 0.77, 0.007)
    for (let k = 0; k < 11; k++)
      cyl(this.feed, M.iron, -0.585 + 0.117 * k, -0.045, 0, 0.053, 0.794, 12, 'z')
    this.ribs = mobile(this.feed)
    for (let k = 0; k < 11; k++)
      box(this.ribs, M.silver, -0.627 + 0.117 * k, 0.029, 0, 0.028, 0.011, 0.743, 0)
    bake(this.ribs)
    bake(this.feed)
    this.inspector = group(bin, 0.305, 0.459, 0)
    for (const d of [-1, 1]) box(this.inspector, M.steel, 0, 0.026, d * 0.39, 0.117, 0.278, 0.046)
    box(this.inspector, M.yellow, 0, 0.169, 0, 0.134, 0.069, 0.817)
    box(this.inspector, M.ice, 0, 0.131, 0, 0.102, 0.018, 0.699)
    bake(this.inspector)
    this.belt = 0
    for (let j = 0; j < 3; j++) {
      let a = group(bin, 0.52 + j * 0.143, 0.396, 0)
      cyl(a, M.dark, 0, 0, 0, 0.079, 0.77, 12, 'z')
      for (let n = 0; n < 6; n++)
        box(a, M.silver, 0, 0, -0.32 + n * 0.124, 0.164, 0.142, 0.054, 0.009).rotation.z = n * 0.45
      this.roll.push(bake(a))
    }
    box(bin, M.stripe, 0.84, 0.52, 0, 0.124, 0.085, 0.822)
    for (let g of [...this.levels, bed, this.pad]) bake(g)
  }
  step(dt, s, target, lights) {
    const stage = Math.min(facility(s), s.settings.decor ? s.settings.decor - 1 : 4)
    this.levels.forEach((g, i) => (g.visible = stage > i && (!s.chamber || i === 0)))
    this.heat += ((s.drive.left ? 1 : 0) - this.heat) * (1 - Math.exp(-dt * (s.drive.left ? 4 : 1.75)))
    const h = this.heat,
      t = (this.clock += dt * (1 + h * 0.83))
    this.hotRing.visible = h > 0.12
    lights.heat.intensity = this.chambers.animate(s.chamber || 0, t, h, lights) + stage * 1.65 + 27 * h
    lights.amber.intensity = 8 + 22 * h

    for (let a of this.arms) {
      a.visible = stage >= 3 && !s.chamber
      a.rotation.z = Math.sin(t * 0.73) * 0.24
    }
    this.inspector.visible = stage >= 2
    const collecting = smooth((target.failure - 0.23) / 0.33)
    const pressure = 0.27 + 0.066 * Math.sin(t * 2.7) + 0.42 * h + 0.185 * target.kick
    this.needles.forEach(
      (o, j) => (o.rotation.z = 2.18 - 4.39 * pressure + 0.068 * Math.sin(t * 5 + j * 3)),
    )
    this.indicators.forEach((o, j) => (o.visible = h > 0.08 && Math.sin(t * 9 + j * pi) > 0.15))
    this.belt += dt * (0.44 + 1.2 * collecting + 0.6 * h)
    this.ribs.position.x = this.belt % 0.117
    this.roll.forEach((o, j) => (o.rotation.z = this.belt * (j % 2 ? 6 : -6)))
    this.vents.forEach((o) => (o.rotation.x = -0.22 - h * 1.19))
    this.steam.forEach((o, i) => {
      const a = (t * 0.84 + i * 0.243) % 1
      o.position.y = -0.37 + a * 1.38
      const cycle = Math.max(0, Math.sin(t * 0.392 - 1.6)) ** 31
      o.scale.setScalar(0.41 + a * 0.93)
      o.material.opacity =
        (s.settings.reduced ? 0 : (s.drive.left ? 0.057 : h * 0.62) + cycle * 0.21) * (1 - a)
    })
    const travel = Math.max(0, -target.lift, smooth((target.failure - 0.65) / 0.35))
    this.pad.position.y = -travel * target.m.size
    const unlock = Math.max(smooth((target.failure - 0.52) / 0.13), smooth(-target.lift * 9))
    this.locks.forEach((o) => (o.position.z = 1.245 + unlock * 0.19 - 0.057 * h))
  }
}

function lampStrip(g) {
  box(g, M.light, 0, 0, 0, 0.27, 0.055, 0.036)
  glow(g, 0, 0, 0.082, 0.87, 0.53, 0xff950d, 0.55)
  return g
}
