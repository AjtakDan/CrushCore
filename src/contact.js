import { Vector3 } from 'three'
const up = new Vector3(0, 1, 0)
const pad = 0.05

// Clip each physical tool path against the same convex stock planes the
// Voronoi generator uses. The tool hits the *near* face, not the block center.
// Update only the scale and translation as the press flattens the billet.
export class Envelope {
  constructor(faces, angle) {
    this.planes = faces.map(({ n, p }) => {
      const normal = n.clone().applyAxisAngle(up, angle)
      return [normal.x, normal.y, normal.z, n.dot(p[0])]
    })
    let top = -Infinity,
      bottom = Infinity
    for (const { p } of faces)
      for (const v of p) {
        top = Math.max(top, v.y)
        bottom = Math.min(bottom, v.y)
      }
    this.bottom = bottom
    this.span = top - bottom
    this.temp = new Vector3()
  }
  resize(width, height) {
    this.xz = 2 / width
    this.y = this.span / height
    this.center = pad - this.bottom / this.y
    this.height = height
  }
  // Returns travel in world units. A glancing path can miss a steep crystal facet.
  travel(o, d) {
    const x = o.x * this.xz,
      y = (o.y - this.center) * this.y,
      z = o.z * this.xz
    const a = d.x * this.xz,
      b = d.y * this.y,
      c = d.z * this.xz
    let lo = 0,
      hi = Infinity
    for (let j = 0; j < this.planes.length; j++) {
      const n = this.planes[j]
      const gap = n[3] - (n[0] * x + n[1] * y + n[2] * z)
      const rate = n[0] * a + n[1] * b + n[2] * c
      if (rate < -1e-8) lo = Math.max(lo, gap / rate)
      else if (rate > 1e-8) hi = Math.min(hi, gap / rate)
      else if (gap < -1e-6) return Infinity
      if (lo > hi + 1e-6) return Infinity
    }
    return lo
  }
  point(o, d, out) {
    const t = this.travel(o, d)
    if (!isFinite(t)) return false
    out.copy(o).addScaledVector(d, t)
    return true
  }
  face(o, out) {
    const d = this.temp.set(0, this.center, 0).sub(o).normalize()
    return this.point(o, d, out)
  }
}

export const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
export const stroke = [
  0.112, 0.101, 0.267, 0.029, 0.023, 0.042, 0.225, 0.068, 0.087, 0.078, 0.152, 0.162, 0.047, 0.063, 0.087,
  0.236, 0.128, 0.336,
]
export const interval = [
  0.303, 0.261, 1.003, 0.164, 0.142, 0.233, 1.1, 0.271, 0.458, 0.59, 0.529, 0.76, 0.19, 0.141, 0.41, 0.878,
  0.571, 1.12,
]
// The contact dwell exceeds one 30Hz frame so impacts are legible in battery mode.
export function cycle(i, elapsed, windup = stroke[i]) {
  const age = elapsed - windup
  if (elapsed < 0 || elapsed > interval[i]) return 0
  if (age < 0) {
    const f = elapsed / windup
    if (i === 0 || i === 1) return f ** 3.25 - Math.sin(Math.PI * f) * 0.086
    if (i === 2 || i >= 7) return smooth(f)
    return f * f
  }
  if (i === 2) return 1 - smooth((age - 0.321) / 0.389)
  if (i <= 1) {
    const a = Math.max(0, age - 0.031)
    return Math.max(0, 1 - a / (i ? 0.125 : 0.146)) ** 2 - 0.068 * Math.sin(Math.min(Math.PI, a * 21)) ** 4
  }
  return 1 - smooth((age - 0.036) / (interval[i] - windup - 0.036))
}
