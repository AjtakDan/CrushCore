import { tooling } from './tooling.js'
import * as T from 'three'
import {
  M,
  pi,
  tau,
  V,
  mesh,
  group,
  mobile,
  bake,
  annulus,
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
} from './metal.js'
import { stage } from './economy.js'
const mount = (p, w = 1.03, d = 0.86) => {
  box(p, M.iron, 0, 0.07, 0, w, 0.14, d)
  box(p, M.steel, 0, 0.153, 0, w * 0.84, 0.12, d * 0.83)
  for (let x of [-1, 1]) for (let z of [-1, 1]) bolt(p, x * w * 0.415, 0.144, z * d * 0.39, 0.043, 'y')
}
function joint(p, x, y, z, r) {
  rim(p, M.rubber, x, y, z + 0.23, r * 1.17, 0.029, 'z')
  cyl(p, M.dark, x, y, z, r, 0.43, 32, 'z')
  for (let [j, m] of [M.yellow, M.iron, M.silver, M.dark].entries())
    cyl(p, m, x, y, z + 0.227 + 0.039 * j, r * (1.15 - 0.21 * j), 0.078, 32, 'z')
  for (let i = 0; i < 6; i++)
    bolt(p, x + Math.sin((i * pi) / 3) * r * 0.91, y + Math.cos((i * pi) / 3) * r * 0.91, z + 0.274, 0.029)
}
function ram(g, k = 1) {
  for (let [y, r, h, m] of [
    [0.98, 0.65, 0.92, M.yellow],
    [0.53, 0.74, 0.19, M.yellow],
    [0.404, 0.57, 0.07, M.dark],
    [1.45, 0.756, 0.16, M.iron],
    [1.55, 0.72, 0.07, M.yellow],
    [1.79, 0.49, 0.44, M.chrome],
    [2.06, 0.57, 0.12, M.steel],
  ])
    cyl(g, m, 0, y, 0, r, h, 64)
  if (k === 0) band(g, M.stripe, 0.745, 0.53, 0.172, -0.63, 1.26)
  radial(
    g,
    8,
    (a, i) => {
      cyl(a, M.chrome, 0, 0.97, 0.65, 0.061, 0.9, 16)
      for (let y of [0.64, 1.32]) cyl(a, M.iron, 0, y, 0.65, 0.087, 0.103, 12)
      bolt(a, 0, 0.53, 0.75, 0.054)
      bolt(a, 0, 1.54, 0.663, 0.061, 'y')
    },
    pi / 8,
  )
  for (let d of [-1, 1])
    hose(
      g,
      [
        [d * 0.45, 0.67, -0.23],
        [d * 0.81, 0.82, -0.3],
        [d * 0.84, 1.51, -0.24],
        [d * 0.44, 1.77, -0.27],
      ],
      0.058,
    )
  label(g, 'CC / H-01', 0, 1.04, 0.705, 0.55, 0.115)
  const head = mobile(g)
  const shaft = (head.userData.shaft = mobile(head, 0, 0.205, 0))
  cyl(shaft, M.chrome, 0, 0.43, 0, 0.444, 0.86, 64)
  for (const y of [0.076, 0.11, 0.736, 0.77]) rim(shaft, M.steel, 0, y, 0, 0.446, 0.004)
  rim(g, M.oil, 0, 0.362, 0, 0.506, 0.026)
  rim(g, M.chrome, 0, 0.384, 0, 0.562, 0.014)
  rim(g, M.brass, 0, 0.424, 0, 0.634, 0.017)
  for (const y of [0.035, 0.065, 0.177]) rim(head, M.steel, 0, y, 0, 0.496, 0.009)

  for (let [y, r, h, m] of [
    [0.233, 0.49, 0.034, M.silver],
    [0.104, 0.5, 0.21, M.iron],
    [0.01, 0.475, 0.034, M.steel],
  ])
    cyl(head, m, 0, y, 0, r, h, 64)
  rim(head, M.silver, 0, 0.207, 0, 0.493, 0.01)
  if (k === 1) {
    cyl(g, M.yellow, 0, 0.81, 0, 0.701, 0.492, 64)
    head.scale.set(1.16, 1.23, 1.16)
    band(g, M.stripe, 0.745, 0.53, 0.172, -0.45, 0.9)
  }
  return head
}
function buildSaw(p) {
  mount(p, 1.19, 0.88)
  const arm = mobile(p)
  box(arm, M.yellow, 0.174, 1.279, 0, 0.388, 1.91, 0.46, 0.075).rotation.z = -0.206
  box(arm, M.iron, 0.183, 1.245, 0.231, 0.172, 1.67, 0.05).rotation.z = -0.206
  rod(arm, M.chrome, [-0.29, 0.43, 0.01], [0.102, 2.13, 0.01], 0.079)
  rod(arm, M.dark, [-0.28, 0.43, 0.01], [-0.086, 1.34, 0.01], 0.112)
  hose(
    arm,
    [
      [-0.183, 0.22, -0.11],
      [-0.374, 1.55, -0.15],
      [0.066, 2.475, -0.072],
      [0.65, 2.127, -0.07],
      [1.175, 1.49, 0.029],
    ],
    0.072,
  )
  joint(arm, 0, 0.4, 0, 0.259)
  joint(arm, 0.36, 2.122, 0, 0.244)
  box(arm, M.yellow, 0.858, 1.66, 0, 1.44, 0.342, 0.416, 0.064).rotation.z = -0.76
  box(arm, M.stripe, 1.016, 1.49, 0.211, 0.38, 0.135, 0.016, 0.004).rotation.z = -0.76
  rod(arm, M.silver, [0.584, 2.247, 0.119], [1.46, 1.39, 0.119], 0.038)
  rod(arm, M.dark, [0.607, 2.229, 0.119], [1.01, 1.832, 0.119], 0.064)
  rod(arm, M.chrome, [0.36, 0.65, 0.12], [0.595, 1.637, 0.12], 0.053)
  rod(arm, M.yellow, [0.36, 0.65, 0.12], [0.504, 1.294, 0.12], 0.082)
  const end = mobile(arm, 1.772, 0.79, 0)
  box(end, M.iron, -0.338, 0.146, 0, 0.648, 0.408, 0.48, 0.054).rotation.z = -0.31
  hose(
    end,
    [
      [-0.24, 0.39, -0.08],
      [-0.63, 0.19, 0.04],
      [-0.54, -0.174, 0.18],
      [-0.279, -0.121, 0.164],
    ],
    0.04,
  )
  const blade = mobile(end, 0, 0, 0.231)
  const path = new T.Shape()
  for (let j = 0; j < 38; j++)
    for (const [a, r] of [
      [0, 0.578],
      [0.52, 0.645],
      [0.9, 0.643],
      [0.76, 0.578],
    ]) {
      const u = ((j + a) * tau) / 38
      path[j + a === 0 ? 'moveTo' : 'lineTo'](Math.cos(u) * r, Math.sin(u) * r)
    }
  path.closePath()
  mesh(
    blade,
    new T.ExtrudeGeometry(path, {
      depth: 0.052,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 1,
    }),
    M.silver,
  )
  cyl(blade, M.iron, 0, 0, 0.045, 0.525, 0.046, 72, 'z')
  for (let j = 0; j < 13; j++)
    rim(blade, j % 3 ? M.steel : M.silver, 0, 0, 0.069, 0.21 + j * 0.024, 0.003, 'z')
  for (let [i, m] of [M.dark, M.chrome, M.iron].entries())
    cyl(blade, m, 0, 0, 0.068 + i * 0.032, 0.164 - i * 0.033, 0.052, 36, 'z')
  bolt(blade, 0, 0, 0.176, 0.065)
  const guard = group(end, 0, 0, 0.257)
  guard.rotation.x = -pi / 2
  band(guard, M.yellow, 0.684, 0, 0.24, -1.47, 1.81)
  band(guard, M.steel, 0.697, 0.103, 0.033, -1.47, 1.81)
  box(end, M.yellow, -0.384, 0.359, 0.367, 0.34, 0.462, 0.089).rotation.z = -0.52
  box(end, M.stripe, -0.343, 0.243, 0.418, 0.293, 0.099, 0.011).rotation.z = -0.52
  for (let x of [-0.49, -0.32]) bolt(end, x, 0.35, 0.416, 0.039)
  return { arm, end, blade }
}
function drill(p) {
  mount(p, 1.33, 0.79)
  for (let z of [-0.24, 0.24]) rod(p, M.chrome, [-0.79, 0.249, z], [0.65, 0.249, z], 0.05)
  const sled = mobile(p)
  box(sled, M.dark, 0, 0.476, 0, 0.65, 0.429, 0.576)
  box(sled, M.yellow, 0, 0.751, 0, 0.754, 0.622, 0.74, 0.066)
  box(sled, M.stripe, 0.015, 0.647, 0.372, 0.58, 0.122, 0.01, 0.004)
  for (let x of [-0.294, 0.294]) for (let y of [0.53, 0.963]) bolt(sled, x, y, 0.378, 0.037)
  for (let i = 0; i < 6; i++)
    box(sled, M.dark, -0.138 + i * 0.061, 0.857, 0.373, 0.032, 0.107, 0.012, 0.004)
  cyl(sled, M.steel, 0.452, 0.743, 0, 0.329, 0.205, 8, 'x')
  hose(
    sled,
    [
      [0.341, 0.519, -0.1],
      [0.611, 1.05, -0.076],
      [0.283, 1.233, 0],
      [-0.089, 1.072, 0.125],
    ],
    0.067,
  )
  const bit = mobile(sled, -0.35, 0.75, 0)
  for (let [x, r, w, m] of [
    [-0.065, 0.283, 0.15, M.iron],
    [-0.184, 0.216, 0.16, M.chrome],
    [-0.28, 0.201, 0.057, M.dark],
    [-0.348, 0.163, 0.098, M.silver],
    [-0.428, 0.128, 0.071, M.iron],
  ])
    cyl(bit, m, x, 0, 0, r, w, 24, 'x')
  cyl(bit, M.silver, -0.761, 0, 0, 0.01, 0.67, 32, 'x', 0.126)
  for (let d of [-1, 1]) {
    const points = []
    for (let i = 0; i <= 70; i++) {
      let f = i / 70,
        t = f * 22,
        r = 0.119 * (1 - f)
      points.push([-0.436 - f * 0.62, Math.cos(t) * r * d, Math.sin(t) * r * d])
    }
    hose(bit, points, 0.023, M.iron, false)
  }
  return { sled, bit }
}
function fieldUnit(g, i) {
  mount(g, 0.92, 0.78)
  const top = mobile(g, 0, 0.79, 0)
  cyl(g, M.steel, 0, 0.39, 0, 0.28, 0.41)
  cyl(g, M.chrome, 0, 0.526, 0, 0.192, 0.45)
  box(top, M.iron, 0, 0, 0, 0.68, 0.622, 0.738, 0.097)
  for (let d of [-1, 1]) {
    box(top, i === 8 ? M.brass : M.yellow, d * 0.32, 0, -0.02, 0.089, 0.51, 0.671)
    hose(
      top,
      [
        [d * 0.304, -0.173, -0.22],
        [d * 0.44, 0.2, -0.37],
        [d * 0.241, 0.46, 0],
        [d * 0.148, 0.21, 0.21],
      ],
      0.046,
    )
  }
  const spinner = mobile(top, 0, 0, 0.34)
  if (i === 7) {
    for (let j = 0; j < 4; j++)
      cyl(spinner, j % 2 ? M.ceramic : M.brass, 0, 0, 0.1 + j * 0.126, 0.263 - j * 0.044, 0.15, 12, 'z')
  } else if (i === 8) {
    for (let j = 0; j < 8; j++) rim(spinner, j % 3 ? M.brass : M.ice, 0, 0, j * 0.06, 0.337, 0.033, 'z')
    cyl(spinner, M.dark, 0, 0, 0.23, 0.26, 0.56, 20, 'z')
  } else if (i === 9) {
    for (let j = 0; j < 5; j++)
      rim(spinner, j % 2 ? M.chrome : M.ice, 0, 0, 0.32 - 0.064 * j, 0.392 - 0.068 * j, 0.034, 'z')
    cyl(spinner, M.dark, 0, 0, 0.15, 0.354, 0.24, 32, 'z', 0.38)
  } else {
    cyl(spinner, M.black, 0, 0, 0.27, 0.273, 0.78, 12, 'z')
    for (let j = 0; j < 6; j++) {
      let f = group(spinner)
      f.rotation.z = (j * pi) / 3
      box(f, M.silver, 0, 0.295, 0.33, 0.109, 0.132, 0.858)
      box(f, M.ice, 0, 0.251, 0.41, 0.054, 0.14, 0.57)
    }
    rim(spinner, M.brass, 0, 0, 0.594, 0.348, 0.04, 'z')
  }
  cyl(spinner, M.ice, 0, 0, 0.29 + i * 0.034, 0.089, 0.06, 24, 'z')
  glow(spinner, 0, 0, 0.71, 0.64, 0.64, 0x33eaff, 0.88)
  return { top, spinner }
}
export const placements = [
  [0, 2.013, 0, 0, 1.21],
  [0, 0, -1.8, 0, 1],
  [0, 2.527, 0, 0, 1.02],
  [-3.13, -0.178, 0.055, 0, 1.035],
  [2.49, -0.155, 0.037, 0, 1.113],
  [0, -0.29, 0, 0, 1],
  [0, -0.02, -2.62, 0, 1],
  [1.73, 1.25, -2.47, -0.61, 0.76],
  [-2.15, 0.02, 1.29, 2.1, 0.73],
  [-1.76, 1.26, -2.46, 0.63, 0.74],
  [2.15, 0.02, 1.29, -2.11, 0.73],
  [0, 0.163, 0, 0, 1],
  [-3.02, -0.178, 0.12, 0, 1.09],
  [2.49, -0.155, 0.04, 0, 1.07],
  [1.73, 1.25, -2.47, -0.61, 0.86],
  [-1.76, 1.26, -2.46, 0.63, 0.89],
  [0, 0.051, 0, 0, 1],
  [0, 0.168, 0, 0, 1],
]
export function model(i) {
  const g = new T.Group(),
    parts = { g, i, up: [] }
  let anchor = g,
    at = [0, 0, 0],
    radius = 0.46
  if (i === 0) {
    parts.head = ram(g)
    at = [0, 0.838, 0]
    radius = 0.665
  }
  if (i === 1) {
    parts.pair = []
    for (let d of [-1, 1]) {
      const station = group(g, d * 1.35, 0, 0)
      mount(station, 0.92, 0.84)
      box(station, M.dark, 0, 0.782, 0, 0.45, 1.25, 0.48)
      joint(station, 0, 1.285, 0, 0.24)
      const gun = group(station, 0, 1.33, 0.26)
      gun.rotation.order = 'YXZ'
      gun.rotation.y = -d * 0.68
      gun.rotation.x = -1.215
      gun.scale.setScalar(0.59)
      gun.translateY(-0.74)
      const head = ram(gun, 0)
      parts.pair.push(head)
    }
    at = [1.35, 0.63, 0]
    radius = 0.339
  }
  if (i === 2) {
    annulus(g, M.yellow, 1.052, 0.856, 0.252, 0.286)
    for (let y of [0.245, 0.553]) annulus(g, M.steel, 1.076, 0.856, y - 0.027, 0.054)
    radial(g, 10, (a) => {
      bolt(a, 0, 0.399, 1.055, 0.058)
    })
    band(g, M.stripe, 1.062, 0.4, 0.21, -0.51, 1.02)
    parts.press = mobile(g)
    parts.struts = mobile(parts.press, 0, 0.105, 0)
    for (let d of [-1, 1]) {
      cyl(g, M.dark, 0.935 * d, 0.76, 0, 0.162, 0.757)
      cyl(g, M.oil, 0.935 * d, 0.19, 0, 0.144, 0.069)
      cyl(parts.struts, M.chrome, 0.935 * d, 0.5, 0, 0.085, 1)
      for (let y of [0.09, 0.2]) cyl(parts.press, M.iron, 0.935 * d, y, 0, 0.144, 0.073)
    }
    for (let [y, m] of [
      [0.02, M.silver],
      [0.08, M.yellow],
      [0.137, M.dark],
    ])
      annulus(parts.press, m, 1.077, 0.723, y, 0.055, 32)
    at = [0, 0.669, 0]
    radius = 1.01
  }
  if (i === 3) {
    Object.assign(parts, buildSaw(g))
    anchor = parts.arm
    at = [0, 0.226, 0]
    radius = 0.43
  }
  if (i === 4) {
    Object.assign(parts, drill(g))
    anchor = parts.sled
    at = [0, 1.05, 0]
    radius = 0.304
  }
  if (i === 5) {
    parts.rotors = []
    for (let d of [-1, 1]) {
      const rot = mobile(g, 0, 0, d * 0.456)
      parts.rotors.push(rot)
      cyl(rot, M.iron, 0, 0, 0, 0.201, 1.69, 16, 'x')
      for (let j = -4; j <= 4; j++) {
        const disk = group(rot, j * 0.18 + 0.044 * d, 0, 0)
        disk.rotation.x = j * 0.43
        cyl(disk, M.silver, 0, 0, 0, 0.304, 0.117, 12, 'x')
        for (let k = 0; k < 8; k++) {
          const a = group(disk)
          a.rotation.x = (k * pi) / 4
          box(a, M.steel, 0, 0.312, 0, 0.113, 0.154, 0.118, 0.008).rotation.x = 0.32
        }
      }
      box(g, M.iron, d * 0.932, 0, 0, 0.182, 0.49, 1.99)
      box(g, M.stripe, d * 0.932, 0.252, 0, 0.172, 0.03, 1.97)
    }
    at = [0.935, 0.293, 0]
    radius = 0.128
  }
  if (i === 6) {
    mount(g, 1.25, 0.78)
    box(g, M.dark, 0, 1.58, 0, 0.68, 3.04, 0.56)
    for (let d of [-1, 1]) {
      cyl(g, M.chrome, 0.363 * d, 1.59, 0.338, 0.075, 2.89)
      box(g, M.yellow, 0.508 * d, 1.6, 0.15, 0.152, 2.94, 0.37)
    }
    parts.weight = mobile(g, 0, 1, 0.42)
    box(parts.weight, M.yellow, 0, 0, 0, 0.878, 0.651, 0.541)
    box(parts.weight, M.stripe, 0, 0, 0.277, 0.708, 0.16, 0.012)
    cyl(parts.weight, M.iron, 0, -0.441, 0, 0.319, 0.313)
    lamp(parts.weight, 0, 0.211, 0.287, 0.52, 0.06, true)
    hose(
      g,
      [
        [0.12, 0.24, 0.31],
        [0.67, 0.43, 0.277],
        [0.61, 0.14, 1.31],
        [0.28, 0.12, 1.92],
      ],
      0.099,
      M.iron,
    )
    at = [0, 3.067, 0.083]
  }
  if (i >= 7 && i <= 10) {
    Object.assign(parts, fieldUnit(g, i))
    at = [0, 0.27, 0]
    radius = 0.36
  }
  if (i === 11) {
    parts.field = mobile(g)
    radial(parts.field, 12, (a, j) => {
      band(a, M.dark, 1.558, 0, 0.15, -0.236, 0.472, 12)
      band(a, M.ice, 1.57, 0, 0.038, -0.18, 0.36, 12)
      box(a, M.silver, 0, 0, 1.546, 0.113, 0.244, 0.234)
      if (j % 3 === 0) glow(a, 0, 0.12, 1.54, 0.87, 0.51, 0x39e8ff)
    })
    radius = 1.61
  }
  if (i >= 12) [anchor, at, radius] = tooling(i, g, parts, mount)
  // Five successive mechanical retrofits. Place them in the moving assembly's own space.
  for (let k = 0; k < 5; k++) {
    const extra = mobile(anchor, ...at)
    parts.up.push(extra)
    const r = radius + 0.016 * k
    if (k === 0) rim(extra, M.steel, 0, 0, 0, r, 0.051)
    if (k === 1)
      radial(extra, 6, (a) => {
        cyl(a, M.chrome, 0, 0, r, 0.037, 0.234, 12)
        cyl(a, M.brass, 0, 0.066, r, 0.049, 0.048, 12)
      })
    if (k === 2) band(extra, M.stripe, r + 0.04, 0, 0.082)
    if (k === 3) for (let y of [-0.083, 0.083]) rim(extra, M.ice, 0, y, 0, r + 0.04, 0.014)
    if (k === 4)
      radial(extra, 8, (a) => {
        box(a, M.ceramic, 0, 0, r + 0.075, 0.082, 0.231, 0.07)
        box(a, M.ice, 0, 0, r + 0.116, 0.037, 0.123, 0.02)
      })
  }
  const moving = []
  g.traverse((o) => {
    if (o.userData.mobile) moving.push(o)
  })
  moving.reverse().forEach(bake)
  bake(g)
  parts.set = (l) => {
    parts.up.forEach((v, j) => (v.visible = j < stage(l)))
    parts.l = l
  }
  parts.set(1)
  return parts
}
