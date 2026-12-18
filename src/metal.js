import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import steelURL from '../assets/steel.png'
export const V = (...a) => new T.Vector3(...a),
  pi = Math.PI,
  tau = pi * 2,
  M = {}
const cache = new Map()
function geo(key, f) {
  if (!cache.has(key)) cache.set(key, f())
  return cache.get(key)
}
export const lit = (color, intensity = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(intensity), toneMapped: false })
export const pbr = (color, metalness, roughness, map, extra) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, map: map || null, ...extra })
export function texture(draw, w = 512, h = 512) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
export async function finish() {
  const im = new Image()
  im.src = steelURL
  await im.decode()
  const scratch = texture(
    (c, w, h) => {
      c.filter = 'contrast(88%) brightness(135%)'
      c.drawImage(im, 0, 0, w, h)
      c.filter = 'none'
      for (let i = 0; i < 4900; i++) {
        const x = Math.random() * w,
          y = Math.random() * h
        c.strokeStyle = Math.random() > 0.52 ? '#ffffff66' : '#352f2980'
        c.lineWidth = 0.2 + Math.random() * 0.95
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + Math.random() ** 3 * 80, y + Math.random() ** 9 * 35)
        c.stroke()
      }
    },
    1024,
    1024,
  )
  const paint = texture(
    (c, w, h) => {
      c.fillStyle = '#ffa204'
      c.fillRect(0, 0, w, h)
      c.globalAlpha = 0.52
      c.globalCompositeOperation = 'multiply'
      c.drawImage(scratch.image, 0, 0, w, h)
      c.globalAlpha = 1
      c.globalCompositeOperation = 'source-over'
      for (let i = 0; i < 2900; i++) {
        let x = Math.random() * w,
          y = Math.random() * h,
          r = 0.6 + Math.random() ** 6 * 6
        if (i < 1450) y = i % 2 ? h - Math.random() * 12 : Math.random() * 12
        c.fillStyle = '#ffcf70'
        c.fillRect(x, y + 1, r * 2, r)
        c.fillStyle = '#322e27'
        c.fillRect(x, y, r * 2, r)
      }
    },
    1024,
    1024,
  )
  const hazard = texture(
    (c, w, h) => {
      c.drawImage(paint.image, 0, 0, w, h)
      c.fillStyle = '#212020'
      c.transform(1, 0, -0.7, 1, 0, 0)
      for (let i = 0; i < 7; i++) c.fillRect(i * 128, 0, 63, h)
      c.globalAlpha = 0.17
      c.drawImage(scratch.image, 0, 0, w, h)
    },
    640,
    128,
  )
  const grain = texture((c, w, h) => {
    c.fillStyle = '#bbb'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 1800; j++) {
      c.fillStyle = 'rgba(36,33,30,' + Math.random() * 0.25 + ')'
      c.fillRect(Math.random() * w, Math.random() * h, 180, 0.7)
    }
    for (let x of [0, w]) {
      let g = c.createRadialGradient(x, 0, 0, x, 0, w * 0.45)
      g.addColorStop(0, '#292522')
      g.addColorStop(1, 'transparent')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
    }
  })
  // The barrel is honed across its circumference, the tread follows the hose.
  // Keep the groove pattern separate from the albedo; the highlights can travel.
  const polish = texture((c, w, h) => {
    const tone = c.createLinearGradient(0, 0, 0, h)
    for (const [at, col] of [
      [0, '#99918a'],
      [0.06, '#d7cfc2'],
      [0.13, '#fffaf5'],
      [0.82, '#e1e3e7'],
      [0.955, '#d8cbb5'],
      [1, '#615349'],
    ])
      tone.addColorStop(at, col)
    c.fillStyle = tone
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = i % 2 ? '#ffffff19' : '#30231413'
      c.fillRect(Math.random() * w, Math.random() * h, 35 + Math.random() * w, 0.61)
    }
  })
  const braid = texture((c, w, h) => {
    c.fillStyle = '#504c49'
    c.fillRect(0, 0, w, h)
    for (let i = -16; i < 32; i++)
      for (const d of [-1, 1]) {
        const x = i * 32
        c.beginPath()
        c.moveTo(x, 0)
        c.lineTo(x + d * h, h)
        c.lineWidth = 12
        c.strokeStyle = '#282527'
        c.stroke()
        c.lineWidth = 5
        c.strokeStyle = '#a5a29e'
        c.stroke()
      }
  })
  braid.repeat.set(4, 1)
  const metal = (col, ro, me = 0.82, map = scratch) =>
    pbr(col, me, ro, map, { roughnessMap: grain, bumpMap: scratch, bumpScale: 0.00043 })
  Object.assign(M, {
    scratch,
    steel: metal(0xb1aaa5, 0.43),
    dark: metal(0x47474a, 0.52, 0.71),
    silver: metal(0xdcd9d6, 0.38),
    chrome: metal(0xfffdfe, 0.32, 0.95, polish),
    grit: pbr(0x736158, 0.34, 0.85, scratch, { bumpMap: scratch, bumpScale: 0.011 }),
    oil: metal(0x3a3028, 0.32, 0.76, grain),
    tread: pbr(0x6a6661, 0.31, 0.54, braid, { bumpMap: braid, bumpScale: 0.003 }),
    iron: metal(0x787374, 0.45),
    yellow: metal(0xfff1de, 0.48, 0.42, paint),
    stripe: metal(0xffffff, 0.53, 0.27, hazard),
    black: pbr(0x141519, 0.22, 0.55),
    rubber: pbr(0x1c1b19, 0.09, 0.69, grain),
    floor: metal(0x5c5753, 0.61, 0.73),
    brass: metal(0xe98639, 0.34),
    ceramic: pbr(0xd3cbbc, 0.25, 0.25),
    glass: pbr(0x253f54, 0.6, 0.18, null, { transparent: true, opacity: 0.61 }),
    light: lit(0xffbb60, 2.9),
    orange: lit(0xff4103),
    ice: lit(0x7af6ff, 1.35),
    white: lit(0xf1f6ff, 1.25),
    red: lit(0xff3411),
    halo: texture(
      (c, w, h) => {
        const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
        for (let [n, a] of [
          [0, 1],
          [0.12, 0.62],
          [0.32, 0.2],
          [0.62, 0.045],
          [1, 0],
        ])
          g.addColorStop(n, 'rgba(255,255,255,' + a + ')')
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
      },
      128,
      128,
    ),
  })
}
export function add(parent, o, x = 0, y = 0, z = 0) {
  parent.add(o)
  o.position.set(x, y, z)
  return o
}
export function group(...a) {
  return add(a[0], new T.Group(), ...a.slice(1))
}
export function mesh(p, g, m, ...xyz) {
  const o = add(p, new T.Mesh(g, m), ...xyz)
  o.castShadow = o.receiveShadow = !m.isMeshBasicMaterial
  return o
}
export function box(p, m, x, y, z, w, h, d, r = 0.023) {
  const g = geo([w, h, d, r].join(), () =>
    r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
  )
  return mesh(p, g, m, x, y, z)
}
export function cyl(p, m, x, y, z, r, h, n = 48, axis = 'y', rt = r) {
  const g = geo('c' + [r, h, n, rt], () => new T.CylinderGeometry(rt, r, h, n))
  const o = mesh(p, g, m, x, y, z)
  if (axis === 'z') o.rotation.x = pi / 2
  if (axis === 'x') o.rotation.z = -pi / 2
  return o
}
export function rim(p, m, x, y, z, r, t, axis = 'y', n = 64) {
  const o = mesh(
    p,
    geo('r' + [r, t, n], () => new T.TorusGeometry(r, t, 6, n)),
    m,
    x,
    y,
    z,
  )
  if (axis === 'y') o.rotation.x = pi / 2
  if (axis === 'x') o.rotation.y = pi / 2
  return o
}
export function band(p, m, r, y, h, start = 0, len = tau, n = 80) {
  const g = geo('s' + [r, h, start, len, n], () => new T.CylinderGeometry(r, r, h, n, 1, true, start, len))
  return mesh(p, g, m, 0, y, 0)
}
export function radial(p, n, fn, offset = 0) {
  for (let i = 0; i < n; i++) {
    let g = group(p)
    g.rotation.y = (tau * i) / n + offset
    fn(g, i)
  }
}
export function bolt(p, x, y, z, size = 0.052, axis = 'z') {
  const g = group(p, x, y, z)
  if (axis === 'z') g.rotation.x = pi / 2
  if (axis === 'x') g.rotation.z = -pi / 2
  cyl(g, M.black, 0, 0, 0, size * 1.3, size * 0.36, 12)
  cyl(g, M.silver, 0, size * 0.36, 0, size, size * 0.56, 6)
  cyl(g, M.dark, 0, size * 0.65, 0, size * 0.51, 0.003, 6)
}
export function rod(p, m, a, b, r, n = 16) {
  const A = V(...a),
    B = V(...b),
    o = cyl(p, m, ...A.clone().lerp(B, 0.5).toArray(), r, A.distanceTo(B), n)
  o.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize())
  return o
}
export function hose(p, points, r = 0.044, m = M.tread, ribs = true) {
  const curve = new T.CatmullRomCurve3(points.map((a) => V(...a)))
  const tube = mesh(p, new T.TubeGeometry(curve, 32, r, 10, false), m)
  if (ribs)
    for (let i = 0; i <= 36; i++) {
      const a = curve.getPointAt(i / 36),
        v = curve.getTangentAt(i / 36)
      const o = cyl(
        p,
        i % 12 === 0 ? M.steel : M.dark,
        ...a.toArray(),
        r * 1.065,
        i % 12 === 0 ? 0.025 : 0.007,
        10,
      )
      o.quaternion.setFromUnitVectors(V(0, 1, 0), v)
    }
  return tube
}
export function label(p, text, x, y, z, w, h, bg = '#171718', color = '#ece8da') {
  const map = texture(
    (c, w, h) => {
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      c.fillStyle = color
      c.font = 'bold 72px monospace'
      c.textAlign = 'center'
      c.fillText(text, w / 2, h * 0.71, w - 24)
    },
    512,
    104,
  )
  return mesh(p, new T.PlaneGeometry(w, h), pbr(0xffffff, 0.25, 0.44, map), x, y, z)
}
export function glow(p, x, y, z, w, h, color = 0xff730e, opacity = 0.65) {
  const o = add(
    p,
    new T.Sprite(
      new T.SpriteMaterial({
        map: M.halo,
        color,
        opacity,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
      }),
    ),
    x,
    y,
    z,
  )
  o.scale.set(w, h, 1)
  o.userData.bloom = opacity
  return o
}
export function lamp(p, x, y, z, w, h, ice = false) {
  box(p, M.black, x, y, z, w + 0.14, h + 0.1, 0.09)
  box(p, ice ? M.ice : M.orange, x, y, z + 0.046, w, h, 0.032)
  box(p, ice ? M.white : M.light, x, y, z + 0.061, w * 0.94, h * 0.65, 0.014)
  glow(p, x, y, z + 0.16, w * 2.7, h * 13, ice ? 0x5cceff : 0xff6103, 1.04)
}
// Bake fixed assemblies by finish. Repeated parts share an instance buffer.
export function bake(root) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert(),
    sets = new Map()
  function collect(p) {
    for (const o of p.children) {
      if (o.userData.mobile) continue
      if (o.isMesh) {
        let set = sets.get(o.material) || []
        set.push(o)
        sets.set(o.material, set)
      } else if (o.isGroup) collect(o)
    }
  }
  collect(root)
  for (const [mat, list] of sets) {
    if (list.length < 2) continue
    const byGeo = new Map(),
      rest = []
    for (const o of list) {
      let g = byGeo.get(o.geometry) || []
      g.push(o)
      byGeo.set(o.geometry, g)
    }
    for (const [geo, batch] of byGeo) {
      if (batch.length < 12) {
        rest.push(...batch)
        continue
      }
      const inst = new T.InstancedMesh(geo, mat, batch.length)
      batch.forEach((o, i) => {
        inst.setMatrixAt(i, inv.clone().multiply(o.matrixWorld))
        o.removeFromParent()
      })
      inst.castShadow = inst.receiveShadow = !mat.isMeshBasicMaterial
      root.add(inst)
    }
    if (rest.length) {
      const parts = rest.map((o) => {
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
        o.removeFromParent()
        return g.applyMatrix4(inv.clone().multiply(o.matrixWorld))
      })
      mesh(root, mergeGeometries(parts), mat)
      parts.forEach((g) => g.dispose())
    }
  }
  root.traverse((o) => {
    if (o.isGroup && o !== root && !o.userData.mobile && !o.children.length) o.visible = false
  })
  return root
}
export function mobile(p, ...a) {
  const g = group(p, ...a)
  g.userData.mobile = true
  return g
}

export function annulus(p, m, radius, bore, y, h, n = 48) {
  const shape = new T.Shape()
  shape.absarc(0, 0, radius, 0, tau, false)
  const hole = new T.Path()
  hole.absarc(0, 0, bore, 0, tau, true)
  shape.holes.push(hole)
  return mesh(
    p,
    geo(
      'a' + [radius, bore, h, n],
      () =>
        new T.ExtrudeGeometry(shape, {
          depth: h,
          curveSegments: n,
          bevelSegments: 1,
          bevelSize: 0.004,
          bevelThickness: 0.004,
        }),
    ),
    m,
    0,
    y,
    0,
  ).rotateX(-pi / 2)
}
