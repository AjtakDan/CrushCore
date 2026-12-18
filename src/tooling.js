import {
  M,
  pi,
  tau,
  group,
  mobile,
  cyl,
  box,
  bolt,
  band,
  rim,
  radial,
  lamp,
  hose,
  rod,
  glow,
} from './metal.js'

// Modular tools use the same collets and rail spacing as the original stations.
// Each actuator has its own local origin so the mounting hardware stays fixed.
export function tooling(i, g, parts, mount) {
  if (i === 12) {
    mount(g, 1.57, 0.94)
    for (const z of [-0.31, 0.31]) rod(g, M.chrome, [-0.69, 0.27, z], [0.87, 0.27, z], 0.065)
    const slide = (parts.slide = mobile(g))
    box(slide, M.iron, 0, 0.4, 0, 1.04, 0.26, 0.86)
    box(slide, M.yellow, -0.11, 0.8, 0, 0.8, 0.68, 0.78, 0.098)
    box(slide, M.stripe, -0.11, 0.72, 0.39, 0.71, 0.14, 0.02)
    for (const z of [-0.29, 0.29]) {
      cyl(slide, M.steel, 0.45, 0.79, z, 0.175, 0.64, 12, 'x')
      cyl(slide, M.chrome, 1.06, 0.79, z, 0.111, 0.76, 24, 'x')
    }
    const carrier = (parts.carrier = mobile(slide, 1.18, 0.79, 0))
    box(carrier, M.dark, 0, 0, -0.26, 0.62, 1.27, 0.3)
    hose(
      slide,
      [
        [-0.37, 0.96, 0],
        [0.06, 1.42, -0.05],
        [0.74, 1.36, -0.24],
        [1.24, 1.15, -0.3],
      ],
      0.064,
    )
    parts.wheels = []
    for (const d of [-1, 1]) {
      const axle = group(carrier, 0.37, d * 0.39, -0.22)
      rod(axle, M.yellow, [-0.39, 0, 0], [0, 0, 0], 0.183)
      cyl(axle, M.iron, 0, 0, 0, 0.24, 0.46, 16, 'z')
      const wheel = mobile(axle, 0, 0, 0.33)
      parts.wheels.push(wheel)
      cyl(wheel, M.dark, 0, 0, 0, 0.356, 0.39, 40, 'z')
      for (let j = 0; j < 20; j++) {
        const a = group(wheel)
        a.rotation.z = (j * pi) / 10
        box(a, M.grit, 0, 0.354, 0, 0.108, 0.06, 0.395, 0.007).rotation.y = -0.08
      }
      cyl(wheel, M.steel, 0, 0, 0.204, 0.272, 0.052, 32, 'z')
      rim(wheel, M.brass, 0, 0, 0.231, 0.197, 0.023, 'z')
      cyl(wheel, M.black, 0, 0, 0.241, 0.131, 0.07, 8, 'z')
      bolt(wheel, 0, 0, 0.285, 0.078)
      const shield = group(axle, 0, 0, 0.32)
      shield.rotation.x = -pi / 2
      band(shield, M.yellow, 0.423, 0, 0.53, d < 0 ? -3.32 : -2.53, 2.64, 24)
    }
    return [slide, [-0.08, 1.09, 0], 0.325]
  }
  if (i === 13) {
    mount(g, 1.34, 1.12)
    const sled = (parts.sled = mobile(g))
    for (const z of [-0.4, 0.4]) rod(g, M.chrome, [-0.89, 0.24, z], [0.67, 0.24, z], 0.055)
    box(sled, M.dark, 0, 0.43, 0, 0.89, 0.29, 1.01)
    box(sled, M.yellow, 0.21, 0.84, 0, 0.58, 0.97, 1.09, 0.11)
    box(sled, M.stripe, 0.21, 0.84, 0.55, 0.487, 0.16, 0.02)
    for (const y of [0.47, 1.17]) bolt(sled, 0.2, y, 0.55)
    parts.chisels = []
    for (let j = 0; j < 5; j++) {
      const y = 0.88 + 0.272 * Math.sin((tau * j) / 5)
      const z = 0.279 * Math.cos((tau * j) / 5)
      cyl(sled, M.steel, -0.421, y, z, 0.158, 0.88, 16, 'x')
      for (let k = 0; k < 4; k++)
        cyl(sled, k === 3 ? M.yellow : M.iron, -0.21 - 0.18 * k, y, z, 0.169, 0.077, 16, 'x')
      const chisel = mobile(sled, -0.814, y, z)
      cyl(chisel, M.chrome, -0.176, 0, 0, 0.094, 0.58, 16, 'x')
      cyl(chisel, M.iron, -0.43, 0, 0, 0.109, 0.124, 12, 'x')
      cyl(chisel, M.silver, -0.53, 0, 0, 0.066, 0.083, 6, 'x', 0.103)
      parts.chisels.push(chisel)
    }
    for (const z of [-0.24, 0.24])
      hose(
        sled,
        [
          [0.34, 1.13, z],
          [0.51, 1.51, z],
          [-0.19, 1.62, z],
          [-0.44, 1.17, z],
        ],
        0.061,
      )
    lamp(sled, -0.1, 0.32, 0.52, 0.47, 0.049)
    return [sled, [0.24, 1.28, 0], 0.294]
  }
  if (i === 14 || i === 15) {
    const cryo = i === 14
    mount(g, 1.05, 0.86)
    const barrel = (parts.barrel = mobile(g, 0, 0.79, 0))
    for (const d of [-1, 1]) {
      box(g, M.iron, d * 0.422, 0.5, 0, 0.13, 0.71, 0.419)
      cyl(g, M.yellow, d * 0.42, 0.79, 0, 0.214, 0.151, 16, 'x')
      bolt(g, d * 0.5, 0.79, 0, 0.108, 'x')
    }
    if (cryo) {
      cyl(barrel, M.ceramic, 0, 0, -0.089, 0.378, 0.812, 32, 'z')
      for (let j = 0; j < 4; j++) rim(barrel, M.iron, 0, 0, -0.398 + j * 0.217, 0.38, 0.029, 'z')
      for (const d of [-1, 1]) {
        cyl(barrel, M.chrome, d * 0.161, 0.377, -0.08, 0.128, 0.841, 24, 'z')
        cyl(barrel, M.ice, d * 0.161, 0.377, 0.32, 0.101, 0.075, 20, 'z')
        hose(
          barrel,
          [
            [d * 0.161, 0.36, -0.36],
            [d * 0.392, 0.338, -0.411],
            [d * 0.367, 0.212, 0.11],
            [d * 0.187, 0.036, 0.489],
          ],
          0.044,
        )
      }
      const nozzle = (parts.nozzle = mobile(barrel, 0, 0, 0.32))
      cyl(nozzle, M.dark, 0, 0, 0.17, 0.31, 0.52, 24, 'z', 0.155)
      for (let j = 0; j < 5; j++)
        rim(nozzle, j % 2 ? M.ceramic : M.ice, 0, 0, j * 0.09, 0.308 - j * 0.026, 0.021, 'z')
      cyl(nozzle, M.ice, 0, 0, 0.447, 0.118, 0.027, 16, 'z')
    } else {
      box(barrel, M.dark, 0, 0, -0.399, 0.731, 0.684, 0.712, 0.089)
      const gun = (parts.gun = mobile(barrel))
      cyl(gun, M.chrome, 0, 0, 0.3, 0.19, 1.37, 32, 'z')
      for (let j = 0; j < 7; j++) rim(gun, j === 6 ? M.iron : M.brass, 0, 0, j * 0.137, 0.241, 0.07, 'z')
      parts.charge = []
      for (let j = 0; j < 4; j++) {
        const a = group(barrel)
        a.rotation.z = (pi * j) / 2 + pi / 4
        box(a, M.yellow, 0, 0.343, 0.257, 0.158, 0.169, 1.36)
        const strip = mobile(a, 0, 0.435, -0.041)
        parts.charge.push(strip)
        box(strip, M.light, 0, 0, 0.434, 0.08, 0.02, 0.89, 0.003)
      }
      rim(gun, M.steel, 0, 0, 0.94, 0.287, 0.056, 'z')
      cyl(gun, M.black, 0, 0, 0.978, 0.176, 0.04, 24, 'z')
    }
    return [g, [0, 0.31, 0], 0.389]
  }
  if (i === 16) {
    const hub = (parts.hub = mobile(g))
    parts.cut = []
    band(hub, M.steel, 1.22, 0, 0.121)
    for (const y of [-0.061, 0.061]) rim(hub, M.brass, 0, y, 0, 1.222, 0.016)
    radial(hub, 3, (a) => {
      box(a, M.iron, 0, 0.13, 1.228, 0.302, 0.364, 0.221)
      box(a, M.stripe, 0, 0.114, 1.343, 0.279, 0.123, 0.018)
      cyl(a, M.yellow, 0, 0.282, 1.194, 0.172, 0.162, 16)
      const blade = mobile(a, 0, 0.271, 1.203)
      parts.cut.push(blade)
      box(blade, M.chrome, 0, 0, 0.224, 0.143, 0.08, 0.58)
      cyl(blade, M.silver, 0, -0.052, 0, 0.31, 0.064, 36, 'y', 0.221)
      cyl(blade, M.dark, 0, -0.007, 0, 0.184, 0.071, 16)
      bolt(blade, 0, 0.053, 0, 0.071, 'y')
    })
    return [g, [0, 0.011, 0], 1.22]
  }
  const stator = (parts.stator = mobile(g))
  const cage = (parts.cage = mobile(g))
  radial(stator, 8, (a) => {
    band(a, M.iron, 1.61, 0, 0.183, -0.365, 0.73, 16)
    band(a, M.stripe, 1.618, 0, 0.083, -0.169, 0.338, 8)
    box(a, M.steel, 0, 0.021, 1.61, 0.302, 0.292, 0.281, 0.053)
    bolt(a, 0, 0.025, 1.748, 0.083)
    for (let y of [-0.102, 0.102]) band(a, M.ice, 1.617, y, 0.012, -0.344, 0.688, 16)
  })
  parts.lenses = []
  radial(cage, 6, (a) => {
    const l = mobile(a, 0, 0, 1.56)
    parts.lenses.push(l)
    box(l, M.ceramic, 0, 0, 0, 0.27, 0.177, 0.31, 0.055)
    cyl(l, M.dark, 0, 0, -0.16, 0.11, 0.126, 12, 'z')
    cyl(l, M.ice, 0, 0, -0.234, 0.084, 0.032, 12, 'z')
    rim(l, M.brass, 0, 0, 0, 0.186, 0.031, 'z', 20)
  })
  return [g, [0, 0.05, 0], 1.68]
}
