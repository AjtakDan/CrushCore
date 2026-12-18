import * as T from 'three'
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
  annulus,
  lamp,
  hose,
  rod,
  glow,
  lit,
} from './metal.js'
export function lighting(scene, renderer) {
  const studio = new T.Scene()
  studio.background = new T.Color(0.085, 0.084, 0.093)
  const panel = (x, y, z, w, h, color, v) => {
    const o = box(studio, lit(color, v), x, y, z, w, h, 0.03, 0)
    o.lookAt(0, 0, 0)
  }
  panel(-3, 4, 3, 3, 6, 0xffeee0, 5)
  panel(-1.88, 3.2, 4.3, 0.15, 5, 0xfff9f2, 9.5)
  panel(3.2, 2.4, -2.94, 0.26, 4.21, 0x97caf7, 7.6)
  panel(4, 2, 2, 0.75, 6, 0xffefe0, 7)
  panel(0, 6, 0, 5, 3, 0xe3efff, 4)
  panel(3, 3, -4, 2, 6, 0xf0f0ff, 6)
  panel(-4, 1, -2, 0.7, 6, 0xff993a, 5)
  panel(0, -3, 3, 5, 1, 0xffac69, 1.8)
  panel(0, 1, 5, 0.74, 6, 0xfffffd, 9)
  panel(-2.2, -0.4, 4, 0.9, 5, 0xdedfff, 5)
  panel(1.58, 1, 4, 0.29, 5, 0xffddb5, 8)
  for (let i = 0; i < 16; i++)
    panel(Math.sin(i * 0.393) * 5, -0.4, Math.cos(i * 0.393) * 5, 0.51, 0.12, 0xff7526, 2)
  const pmrem = new T.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(studio, 0.015, 0.1, 20).texture
  pmrem.dispose()
  scene.environmentIntensity = 0.79
  const key = new T.DirectionalLight(0xffe6cc, 3.17)
  key.position.set(-3.6, 7, 4.2)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -4.8, right: 4.8, top: 4.8, bottom: -4.8, near: 0.1, far: 19 })
  key.shadow.mapSize.set(1536, 1536)
  key.shadow.bias = -0.00022
  key.shadow.normalBias = 0.009
  key.shadow.radius = 2
  const rimLight = new T.DirectionalLight(0xc3deff, 4.5)
  rimLight.position.set(3, 5, -4)
  const heat = new T.PointLight(0xff751c, 16, 5)
  heat.position.set(-1.6, 1.45, -1.32)
  const flash = new T.PointLight(0xff651a, 0, 4)
  const field = new T.PointLight(0x55dbff, 0, 5)
  field.position.set(1, 1, -1.4)
  const amber = new T.PointLight(0xff730e, 11, 4.6)
  amber.position.set(1.46, 0.51, 2.91)
  scene.add(amber, key, rimLight, heat, flash, field, new T.HemisphereLight(0xdce9ff, 0x966742, 0.41))
  return { key, heat, flash, field, amber, rimLight, driveColor: new T.Color(0xff841b) }
}
export function workshop(scene) {
  const base = group(scene),
    hall = group(scene),
    fans = [],
    belts = []
  const drum = (m, r, y, h) => annulus(base, m, r, 1.218, y - h / 2, h)
  // The elevator shaft stays open throughout the loading cycle.
  for (let j = 0; j < 4; j++) rim(base, j % 2 ? M.iron : M.dark, 0, -0.209 - 0.284 * j, 0, 1.215, 0.011)
  radial(base, 8, (o) => {
    cyl(o, M.steel, 0, -0.71, 1.215, 0.021, 1.33, 10)
    box(o, M.light, 0, -0.165, 1.203, 0.053, 0.025, 0.023, 0)
  })
  drum(M.dark, 2.4, -1.04, 0.37)
  drum(M.black, 2.255, -0.64, 0.58)
  drum(M.steel, 2.33, -0.46, 0.32)
  drum(M.dark, 2.3, -0.24, 0.23)
  drum(M.silver, 2.23, -0.145, 0.125)
  drum(M.iron, 2.08, -0.059, 0.11)
  drum(M.steel, 1.79, -0.025, 0.05)
  for (const [j, r] of [1.32, 1.36, 1.74, 1.79, 1.83, 2.05, 2.17].entries())
    rim(base, j % 2 ? M.silver : M.dark, 0, r > 2.08 ? -0.081 : 0, 0, r, 0.009)
  for (let y of [-0.61, -0.32, -0.29, -0.23, -0.16, -0.86])
    rim(base, M.silver, 0, y, 0, y < -0.3 ? 2.319 : 2.287, 0.017)
  radial(
    base,
    10,
    (g, i) => {
      band(g, M.stripe, 2.338, -0.456, 0.2, -0.234, 0.468, 16)
      lamp(g, 0, -0.741, 2.299, 0.715, 0.084)
      glow(g, 0, -0.75, 2.4, 1.65, 0.85, 0xff6804, 1.17)
      g = group(g)
      g.rotation.y = pi / 10
      box(g, M.iron, 0, -0.56, 2.341, 0.224, 0.89, 0.137)
      box(g, M.steel, 0, -0.19, 2.24, 0.26, 0.4, 0.19).rotation.x = -0.48
      box(g, M.steel, 0, -0.035, 2.075, 0.26, 0.105, 0.36)
      box(g, M.dark, 0, -0.95, 2.4, 0.34, 0.18, 0.26)
      for (const y of [-0.41, -0.82]) bolt(g, 0, y, 2.42, 0.066)
      bolt(g, 0, 0.022, 2.05, 0.069, 'y')
      for (let a of [-0.28, 0.28]) bolt(g, a, 0.001, 1.95, 0.046, 'y')
      if (i % 2 === 0 && i !== 0)
        hose(
          g,
          [
            [0.28, -0.73, 2.27],
            [0.28, -0.68, 2.6],
            [0.26, -0.98, 2.91],
            [0.24, -1.18, 3.06],
          ],
          0.069,
        )
    },
    0.015,
  )
  radial(base, 30, (g) => {
    cyl(g, M.black, 0, 0.002, 1.64, 0.045, 0.009, 14)
    cyl(g, M.iron, 0, 0.007, 1.64, 0.031, 0.009, 6)
  })
  // Steel gratings and recessed underfloor lamps
  box(hall, M.black, 0, -1.32, 0, 32, 0.18, 32, 0)
  for (let x = -5; x <= 5; x++)
    for (let z = -5; z <= 5; z++) {
      const g = group(hall, x * 1.53, -1.095, z * 1.53)
      if (Math.hypot(x, z) < 1.1) continue
      box(g, M.floor, 0, 0, 0, 1.52, 0.11, 1.52, 0.012)
      if (Math.hypot(x, z) > 4) continue
      box(g, M.black, 0, 0.053, 0, 1.28, 0.025, 1.24, 0)
      if ((x + z) % 3 === 0) box(g, M.orange, 0, 0.065, 0, 1, 0.005, 0.05, 0)
      for (let j = -6; j <= 6; j++) {
        box(g, M.iron, 0, 0.076, j * 0.096, 1.28, 0.02, 0.018, 0)
        box(g, M.steel, j * 0.096, 0.074, 0, 0.017, 0.024, 1.23, 0)
      }
      for (let a of [-0.688, 0.688]) for (let b of [-0.688, 0.688]) bolt(g, a, 0.055, b, 0.033, 'y')
    }
  const bin = mobile(base, 1.42, -0.978, 2.52)
  bin.rotation.y = 0.35
  box(bin, M.iron, 0, 0.036, 0, 1.9, 0.12, 0.87)
  for (let d of [-1, 1]) {
    box(bin, M.steel, 0, 0.244, d * 0.438, 1.94, 0.45, 0.048)
    box(bin, M.iron, 0.944 * d, 0.244, 0, 0.052, 0.45, 0.9)
    for (let x of [-0.8, 0.8]) bolt(bin, x, 0.31, 0.47, 0.035)
  }
  label(bin, 'RECOVERY', 0, 0.27, 0.468, 0.62, 0.125)
  for (let d of [-1, 1]) {
    const rail = group(base, 3.33 * d, -0.42, 0.06)
    box(rail, M.dark, 0, -0.36, 0, 1.96, 0.6, 1.13)
    box(rail, M.iron, -0.29 * d, 0.12, 0, 1.5, 0.19, 0.91)
    for (let a of [-0.57, 0.57]) {
      box(rail, M.steel, 0, 0, a, 2.04, 0.24, 0.135)
      for (let x of [-0.9, -0.35, 0.35, 0.9]) bolt(rail, x, 0.123, a, 0.048, 'y')
    }
    lamp(rail, 0, -0.363, 0.566, 0.8, 0.067)
    const belt = mobile(rail)
    belts.push(belt)
    for (let i = -5; i < 5; i++)
      cyl(belt, i === -1 ? M.iron : M.steel, i * 0.2 + 0.1, 0.036, 0, 0.094, 1.05, 16, 'z')
    bake(belt)
  }
  // Back wall, ducts, gantry, maintenance platforms and louvred extractor fans
  radial(
    hall,
    16,
    (g, i) => {
      g.rotation.y += pi
      g.position.set(-Math.sin(g.rotation.y) * 8, 0, -Math.cos(g.rotation.y) * 8)
      box(g, M.dark, 0, 2.6, -0.2, 3.22, 8, 0.35, 0)
      box(g, M.black, 0, 2, -0.01, 2.92, 5.6, 0.15, 0)
      for (let j = 0; j < 8; j++) box(g, M.dark, 0, j * 0.63 - 0.5, 0.08, 2.9, 0.59, 0.06, 0)
      box(g, M.iron, -1.5, 2.8, 0.16, 0.22, 8, 0.27)
      for (let x of [-1.12, -0.83, 1.21]) {
        cyl(g, M.iron, x, 2.8, 0.44, 0.113, 8, 16)
        for (let y of [-0.6, 0.1, 1.78, 3.82, 5.82]) cyl(g, M.steel, x, y, 0.44, 0.141, 0.075, 16)
      }
      if (i % 2 && i !== 9) {
        box(g, M.floor, 0.14, 2.83, 0.47, 1.59, 1.58, 0.29)
        cyl(g, M.black, 0.14, 2.83, 0.63, 0.717, 0.08, 32, 'z')
        const fan = mobile(g, 0.14, 2.83, 0.7)
        fans.push(fan)
        radial(fan, 8, (f) => (box(f, M.iron, 0, 0.013, 0.37, 0.229, 0.04, 0.58).rotation.z = 0.28))
        bake(fan)
        rim(g, M.iron, 0.14, 2.83, 0.72, 0.69, 0.038, 'z')
        for (let j = -5; j <= 5; j++) box(g, M.dark, 0.14, 2.83 + j * 0.12, 0.792, 1.37, 0.032, 0.049, 0)
      }
      lamp(g, 0.05, i % 2 ? 1.937 : 3.16, 0.6, 1.12, 0.069)
      lamp(g, 0, 4.62, 0.45, 1.68, 0.125, true)
      box(g, M.dark, 0, 0.88, 0.81, 3.2, 0.28, 1.54)
      for (let x of [-1.3, 0, 1.3]) rod(g, M.yellow, [x, 0.94, 1.53], [x, 1.85, 1.53], 0.027, 8)
      for (let y of [1.42, 1.84]) rod(g, M.yellow, [-1.33, y, 1.53], [1.33, y, 1.53], 0.029, 10)
      if (i !== 0 && i !== 8) {
        const cabinet = group(g, 0.2, 0.137, 1.39)
        box(cabinet, M.floor, 0, -0.04, 0, 1.59, 2.27, 1.23, 0.085)
        box(cabinet, M.dark, 0, -0.07, 0.62, 1.37, 1.91, 0.094)
        box(cabinet, M.black, 0, 0.15, 0.68, 0.87, 1.04, 0.038)
        for (let j = 0; j < 11; j++) box(cabinet, M.iron, 0, j * 0.086 - 0.28, 0.712, 0.83, 0.038, 0.045, 0)
        lamp(cabinet, 0, -0.633, 0.69, 0.6, 0.055)
        for (let x of [-0.62, 0.62]) for (let y of [-0.85, 0.78]) bolt(cabinet, x, y, 0.67, 0.04)
      }
    },
    -0.035,
  )
  bake(hall)
  hall.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false
      o.receiveShadow = false
    }
  })
  bake(bin)
  bake(base)
  bin.visible = true
  return {
    bin,
    animate(t, moving) {
      fans.forEach((f) => f.rotation.set(pi / 2, t * 1.7, 0))
      if (moving) belts.forEach((g, i) => (g.position.x = (i ? 1 : -1) * (((t * 0.38) % 0.2) - 0.1)))
    },
  }
}
