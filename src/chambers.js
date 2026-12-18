import {
  M,
  pi,
  tau,
  group,
  mobile,
  bake,
  cyl,
  box,
  bolt,
  band,
  rim,
  label,
  radial,
  lamp,
  hose,
  rod,
  glow,
  lit,
  annulus,
} from './metal.js'

// Ambient light comes from the existing rig. Auxiliary chambers add no lights,
// post processes or render targets. Only the selected assembly enters the scene.
const palettes = [
  [0xffe6ce, 0xff721d, 0xff730e, 0xc3deff, 0x272426, 10],
  [0xffdcac, 0xff4912, 0xff9a26, 0xffc089, 0x43251c, 21],
  [0xcfe8ff, 0x47c7ff, 0xa9d9ff, 0x9fe5ff, 0x203847, 15],
  [0xecf1ff, 0x9fffe8, 0xffb25f, 0xafe5ff, 0x28313a, 11],
  [0xe3dbff, 0x875dee, 0x81d0ff, 0x9da2ff, 0x211c36, 19],
]
function vessel(g, x, r, y, tone, collar) {
  cyl(g, tone, x, y, 0, r, 4.76, 36)
  for (const d of [-1, 1]) {
    const cap = cyl(g, tone, x, y + d * 2.52, 0, r, 0.28, 32, 'y', r * 0.68)
    if (d < 0) cap.rotation.z = pi
    cyl(g, M.steel, x, y + d * 2.79, 0, r * 0.42, 0.36, 20)
  }
  for (const k of [-2, -1, 1, 2]) {
    cyl(g, collar, x, y + k * 1.14, 0, r + 0.04, 0.126, 36)
    rim(g, M.iron, x, y + k * 1.14 + 0.089, 0, r + 0.015, 0.021)
  }
}

function foundry(g) {
  const melts = [],
    pistons = []
  const molten = lit(0xff6a16, 2.4)
  for (const d of [-1, 1]) {
    const bay = group(g, d * 2.5, 0, -4.41)
    bay.rotation.y = -d * 0.24
    vessel(bay, 1.21 * d, 0.438, 1.68, M.dark, M.steel)
    for (let k = 0; k < 2; k++) {
      const o = group(bay, k * 0.54 * d, -0.18, -0.21)
      box(o, M.dark, 0, 1.68, 0, 0.49, 5.1, 1.12)
      box(o, M.steel, 0, 2.8, 0.33, 0.57, 1.43, 0.68)
      cyl(o, M.chrome, 0, 1.31, 0.53, 0.164, 2, 20)
      for (let y of [2.26, 3.37]) box(o, M.iron, 0, y, 0.51, 0.61, 0.18, 0.46)
    }
    const die = mobile(bay, d * 0.27, 1.56, 0.46)
    box(die, M.iron, 0, 0, 0, 1.36, 0.41, 0.76)
    box(die, M.stripe, 0, 0, 0.396, 1.13, 0.205, 0.034)
    for (const k of [-1, 1]) cyl(die, M.dark, k * 0.28, 0.44, 0.03, 0.19, 0.64, 16)
    pistons.push(bake(die))
    const pot = group(bay, -0.29 * d, 0.63, 0.1)
    annulus(pot, M.dark, 0.86, 0.687, -1.34, 1.37, 24)
    rim(pot, M.iron, 0, 0.032, 0, 0.795, 0.079)
    cyl(pot, molten, 0, -0.061, 0, 0.704, 0.052, 36)
    const spout = group(pot, -d * 0.586, 0, 0.16)
    spout.rotation.y = -d * 1.07
    box(spout, M.iron, 0, -0.108, 0.436, 0.43, 0.15, 1.24)
    for (const k of [-1, 1]) box(spout, M.dark, k * 0.192, -0.032, 0.436, 0.076, 0.24, 1.26)
    const stream = mobile(spout, 0, -0.006, 0.417)
    box(stream, molten, 0, 0, 0, 0.277, 0.073, 1.21)
    cyl(stream, molten, 0, -0.68, 0.56, 0.094, 1.42, 14, 'y', 0.15)
    for (let j = 0; j < 4; j++) rim(stream, M.light, 0, -0.31 * j, 0.56, 0.116, 0.012, 'y', 12)
    melts.push(bake(stream))
    glow(spout, 0, 0.14, 0.76, 1.57, 1.75, 0xff4b0a, 0.93)
    label(bay, 'CAST    /    0' + (d === 1 ? '2' : '1'), 0.26 * d, 2.72, 0.69, 0.97, 0.219)
    hose(
      bay,
      [
        [1.27 * d, 0.73, 0.02],
        [1.24 * d, 2.49, 0.33],
        [0.77 * d, 3.31, 0.42],
        [0.43 * d, 3.83, 0.21],
      ],
      0.122,
      M.brass,
      false,
    )
  }
  const oven = group(g, 0, 1.37, -5.34)
  box(oven, M.floor, 0, 0, 0, 3.1, 4.34, 0.9)
  for (let k = 0; k < 4; k++) {
    rim(oven, k % 2 ? M.iron : M.dark, 0, 0, 0.56 + k * 0.051, 1.295 - 0.117 * k, 0.092, 'z')
  }
  cyl(oven, molten, 0, 0, 0.513, 1.109, 0.091, 40, 'z')
  for (let k = -4; k <= 4; k++) box(oven, M.iron, 0, 0.204 * k, 0.653, 2, 0.157, 0.093)
  glow(oven, 0, 0, 0.711, 3.86, 3.51, 0xff5806, 0.42)
  return (t, h) => {
    for (const o of melts) o.scale.x = 0.93 + 0.06 * Math.sin(t * 7) + h * 0.14
    pistons.forEach((p, j) => (p.position.y = 1.84 + 0.474 * Math.cos(t * 1.56 + j * pi)))
  }
}

function cryogenic(g) {
  const vapor = [],
    heads = []
  for (const d of [-1, 1]) {
    const rack = group(g, d * 2.346, 0, -4.54)
    vessel(rack, 0.37 * d, 0.827, 1.733, M.ceramic, M.silver)
    const sign = group(rack, 0.37 * d, 2.419, 0.834)
    box(sign, M.iron, 0, 0, 0, 0.938, 0.395, 0.12)
    label(sign, 'LN2   /   ' + (d === 1 ? 'B' : 'A'), 0, 0, 0.065, 0.855, 0.218, '#223b42', '#b4fbff')
    for (let k = 0; k < 3; k++) {
      const x = -d * (0.43 + 0.263 * k)
      const y = 1.134 + k * 0.662
      hose(
        rack,
        [
          [x, -1, 0.37],
          [x, y, 0.37],
          [x + d * 0.064, y + 0.343, 0.42],
          [d * 0.091, y + 0.413, 0.663],
        ],
        0.112,
        M.ceramic,
        false,
      )
      for (let j = 0; j < 5; j++)
        cyl(rack, j === 3 ? M.ice : M.iron, x, y - 0.092 - 0.351 * j, 0.37, 0.128, 0.077, 12)
      rim(rack, M.silver, x, y, 0.37, 0.128, 0.019)
    }
    const vent = group(rack, -0.97 * d, 0.039, 0.461)
    cyl(vent, M.iron, 0, 0, 0, 0.287, 1.58, 20)
    const valve = mobile(vent, 0, 0.823, 0)
    cyl(valve, M.ceramic, 0, 0, 0, 0.323, 0.127, 20)
    rim(valve, M.ice, 0, -0.059, 0, 0.311, 0.018)
    heads.push(bake(valve))
    for (let j = 0; j < 5; j++) {
      const o = glow(vent, 0, 0.72, 0.345, 1, 1, 0xc5efff, 0.21)
      delete o.userData.bloom
      vapor.push(o)
    }
    for (let k = 0; k < 4; k++) {
      const x = d * (1.68 + 0.262 * k)
      cyl(rack, M.silver, x, 1.611, -0.74, 0.117, 5.21, 12)
      cyl(rack, M.ice, x, 1.478, -0.74, 0.126, 0.055, 12)
    }
  }
  box(g, M.iron, 0, 1.99, -5.89, 3.08, 5.65, 1.05)
  for (let k = -4; k <= 4; k++) {
    box(g, M.ceramic, k * 0.295, 1.975, -5.257, 0.205, 5.05, 0.238)
    box(g, M.ice, k * 0.295 + 0.148, 1.97, -5.279, 0.062, 4.9, 0.071)
  }
  return (t, h) => {
    heads.forEach((o, j) => (o.position.y = 0.896 + 0.072 * Math.sin(t + j * pi) + h * 0.061))
    vapor.forEach((o, j) => {
      const f = (t * 0.42 + j * 0.2) % 1
      o.position.y = 0.872 + f * 1.741
      o.position.x = 0.35 * Math.sin(j + f * 2.4)
      o.scale.setScalar(0.51 + f * 1.693)
      o.material.opacity = (0.28 + h * 0.079) * Math.sin(f * pi)
    })
  }
}

function precision(g) {
  const arms = [],
    graphs = []
  for (const d of [-1, 1]) {
    const cell = group(g, d * 2.383, 0, -4.6)
    cell.rotation.y = -d * 0.216
    box(cell, M.ceramic, 0, 1.65, -0.239, 2.58, 5.25, 0.84)
    box(cell, M.dark, 0, 1.68, 0.21, 2.31, 4.44, 0.15)
    box(cell, M.black, 0, 1.98, 0.33, 1.95, 1.218, 0.16)
    label(
      cell,
      'SPECTRAL    /    0' + (d === 1 ? '2' : '1'),
      0,
      2.389,
      0.417,
      1.644,
      0.213,
      '#111c1f',
      '#b4fbff',
    )
    for (let j = 0; j < 14; j++) {
      const x = (j - 6.5) * 0.123
      box(cell, M.floor, x, 1.866, 0.423, 0.088, 0.729, 0.021, 0)
      const stripe = mobile(cell, x, 1.497, 0.444)
      box(stripe, j > 10 ? M.light : M.ice, 0, 0.327, 0, 0.076, 0.654, 0.024, 0)
      graphs.push(stripe)
    }
    for (const n of [-1, 1]) lamp(cell, n * 0.561, 3.134, 0.361, 0.956, 0.052, true)
    box(cell, M.iron, 0, 0.03, 0.365, 2.19, 1.43, 0.619)
    for (let j = 0; j < 6; j++) box(cell, M.dark, 0, 0.117 * j - 0.369, 0.679, 1.9, 0.078, 0.058, 0)
    const arm = mobile(cell, -d * 0.217, 0.448, 0.784)
    cyl(cell, M.ceramic, -d * 0.217, 0.448, 0.72, 0.295, 0.298, 28, 'z')
    cyl(arm, M.steel, 0, 0, 0.194, 0.217, 0.189, 24, 'z')
    rod(arm, M.ceramic, [0, 0, 0.164], [-d * 0.704, 0.782, 0.164], 0.146)
    const wrist = mobile(arm, -d * 0.704, 0.782, 0.164)
    cyl(wrist, M.iron, 0, 0, 0, 0.216, 0.318, 20, 'z')
    cylinderJaw(wrist, d)
    arms.push([bake(arm), bake(wrist)])
  }
  const bench = group(g, 0, -0.419, -4.617)
  box(bench, M.dark, 0, 0, 0, 3, 1.112, 1.33)
  box(bench, M.ceramic, 0, 0.605, 0, 3.18, 0.169, 1.52)
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.53
    box(bench, M.iron, x, 0.884, 0, 0.401, 0.381, 0.443)
    box(bench, M.ice, x, 0.943, 0.223, 0.284, 0.031, 0.023)
  }
  return (t, h) => {
    arms.forEach(([a, b], j) => {
      a.rotation.z = 0.459 * Math.cos(t * 0.89 + j * pi)
      b.rotation.z = -0.42 * Math.sin(t * 1.21 + j * pi)
    })
    graphs.forEach(
      (o, i) =>
        (o.scale.y = 0.514 + 0.28 * Math.sin(i * 0.47 + t * 1.52) + 0.1 * Math.cos(i + t * 2) + h * 0.13),
    )
  }
}
function cylinderJaw(wrist, d) {
  rod(wrist, M.silver, [0, 0, 0.096], [-d * 0.815, -0.515, 0.113], 0.11)
  const tip = group(wrist, -d * 0.815, -0.515, 0.113)
  box(tip, M.yellow, 0, 0, 0, 0.385, 0.326, 0.298)
  for (const s of [-1, 1]) box(tip, M.dark, s * 0.139, -0.247, 0, 0.056, 0.253, 0.123)
  bolt(tip, 0, 0, 0.157, 0.079)
}

function containment(g) {
  const rings = []
  const blue = lit(0x7394ff, 1.85)
  for (const d of [-1, 1]) {
    const tower = group(g, d * 3.23, 1.615, -4.25)
    box(tower, M.dark, 0, 0, 0, 0.816, 5.36, 1.741)
    for (let j = -5; j <= 5; j++) {
      box(tower, M.steel, 0, j * 0.411, 0.326, 1.2, 0.222, 1.36)
      box(tower, j % 3 ? blue : M.ice, 0, j * 0.411, 1.02, 0.779, 0.045, 0.073)
    }
    rod(tower, M.chrome, [-d * 0.22, 1.6, 0.02], [-d * 1.52, 3.22, 0.02], 0.135)
  }
  for (let j = 0; j < 3; j++) {
    const brace = group(g, 0, 1.45, -4.99 + j * 0.297)
    const r = 2.65 - j * 0.445
    brace.rotation.x = pi / 2
    const loop = mobile(brace)
    radial(loop, 14, (o, k) => {
      band(o, M.iron, r, 0, 0.24, -0.203, 0.406, 6)
      band(o, k % 3 ? blue : M.ice, r - 0.029, -0.126, 0.031, -0.165, 0.33, 6)
      box(o, M.dark, 0, 0, r, 0.133, 0.36, 0.33)
      box(o, M.silver, 0, -0.186, r, 0.281, 0.067, 0.201)
      if (j === 0) box(o, M.brass, 0, 0.058, r, 0.219, 0.146, 0.488)
    })
    rim(loop, M.iron, 0, -0.083, 0, r + 0.108, 0.046)
    rim(loop, blue, 0, -0.153, 0, r - 0.129, 0.013)
    rings.push(bake(loop))
  }
  return (t) => rings.forEach((o, j) => (o.rotation.y = t * (j % 2 ? -0.113 : 0.073) * (j + 1)))
}

// Tool-side manifolds and guards stay legible in the close camera, even
// when the fully equipped machine bank obscures the back wall.
function serviceRing(g, id) {
  const panel = [null, M.iron, M.ceramic, M.silver, M.dark][id]
  const tint = [null, lit(0xff6814, 2.4), M.ice, lit(0x71ffcc, 1.52), lit(0x9a80ff, 1.72)][id]
  const carrier = mobile(g)
  const shutters = []
  radial(carrier, id === 4 ? 20 : 12, (o, i) => {
    const l = id === 4 ? 0.122 : 0.211
    band(o, panel, 2.358, -0.15, 0.202, -l, 2 * l, 12)
    band(o, M.black, 2.368, -0.15, 0.114, -l + 0.02, 2 * l - 0.04, 12)
    band(o, tint, 2.374, -0.15, 0.049, -l + 0.028, 2 * l - 0.056, 12)
    for (const k of [-1, 1]) bolt(o, k * (id === 4 ? 0.25 : 0.434), -0.147, 2.331, 0.037)
    if (id === 1)
      for (let k = -2; k <= 2; k++)
        box(o, M.iron, k * 0.148, -0.15, 2.382 - k * k * 0.006, 0.041, 0.156, 0.036, 0.006).rotation.z =
          0.32
    if (id === 2) for (const y of [-0.224, -0.075]) band(o, M.chrome, 2.38, y, 0.024, -l, 2 * l, 10)
    if (id === 3) {
      const slide = mobile(o, 0, -0.15, 2.395)
      box(slide, M.white, 0, 0, 0, 0.076, 0.073, 0.022, 0.004)
      shutters.push(slide)
    }
  })
  bake(carrier)
  for (const d of [-1, 1]) {
    const block = group(g, d * 2.914, -0.642, 0.57)
    box(block, panel, 0, 0, 0, 1.144, 0.484, 0.154, 0.034)
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.191
      if (id === 1) {
        box(block, M.black, x, 0, 0.091, 0.147, 0.374, 0.043)
        box(block, tint, x, 0.013, 0.124, 0.092, 0.271, 0.014)
      } else if (id === 2) {
        cyl(block, M.ceramic, x, 0.012, 0.114, 0.069, 0.48, 18)
        for (const y of [-0.151, 0.153]) cyl(block, M.iron, x, y, 0.114, 0.079, 0.036, 12)
      } else if (id === 3) {
        box(block, M.dark, x, 0, 0.089, 0.133, 0.326, 0.032)
        box(block, tint, x, -0.085, 0.121, 0.09, 0.037, 0.034, 0)
        bolt(block, x, 0.043, 0.144, 0.04)
      } else {
        rim(block, M.brass, x, 0, 0.12, 0.17, 0.029, 'x', 18)
        rim(block, tint, x + 0.061, 0, 0.12, 0.147, 0.014, 'x', 18)
      }
    }
    const duct = group(g, d * 3.23, 1.69, -2.36)
    for (let j = 0; j < (id === 2 ? 3 : 2); j++) {
      const x = d * (j * 0.263 - 0.175)
      cyl(duct, panel, x, 0, 0, 0.129, 4.84, 20)
      for (let y = -1.87; y < 2.1; y += 0.627) {
        cyl(duct, M.iron, x, y, 0, 0.151, 0.117, 20)
        cyl(duct, tint, x, y - 0.109, 0, 0.135, 0.041, 20)
      }
    }
  }
  return (t, h) => {
    if (id === 4) carrier.rotation.y = t * 0.169
    for (const o of shutters) o.position.x = 0.282 * Math.sin(t * 2.56)
  }
}
const build = [null, foundry, cryogenic, precision, containment]
export class Chambers {
  constructor(scene) {
    this.scene = scene
    this.cache = []
    this.id = -1
  }
  switch(id) {
    if (this.current) this.current.g.removeFromParent()
    this.id = id
    this.current = null
    if (!id) return
    if (!this.cache[id]) {
      const g = group(this.scene)
      const world = build[id](g),
        service = serviceRing(g, id)
      const animate = (t, h) => {
        world(t, h)
        service(t, h)
      }
      bake(g)
      g.traverse((o) => {
        if (o.isMesh) o.castShadow = o.receiveShadow = false
      })
      this.cache[id] = { g, animate }
    }
    this.current = this.cache[id]
    this.scene.add(this.current.g)
  }
  animate(id, t, h, lights) {
    if (id !== this.id) this.switch(id)
    this.current?.animate(t, h)
    const [key, heat, fill, rimTone, fog] = palettes[id]
    lights.key.color.setHex(key).lerp(lights.driveColor, h * 0.74)
    lights.heat.color.setHex(heat).lerp(lights.driveColor, h)
    lights.amber.color.setHex(fill).lerp(lights.driveColor, h)
    lights.rimLight.color.setHex(rimTone)
    this.scene.fog?.color.setHex(fog)
    this.scene.background?.setHex(fog)
    return palettes[id][5]
  }
}
