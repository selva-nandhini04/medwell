/**
 * Geometry for the Living Thread: smooth curves through points, sampled evenly along their
 * length, with the normals and running extents the renderer and the scroll mapping need.
 */

export type Pt = [number, number]

/** Small, fast, seeded random numbers, so a rebuild lays the same fibres in the same places. */
export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/**
 * Centripetal Catmull–Rom (α = 0.5) through the points, as cubic Bézier segments. Unlike the
 * uniform kind it never overshoots or loops where points are unevenly spaced.
 */
function segments(pts: Pt[]): [Pt, Pt, Pt, Pt][] {
  const out: [Pt, Pt, Pt, Pt][] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    const l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1])
    const l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1])
    const l3 = Math.hypot(p3[0] - p2[0], p3[1] - p2[1])
    const a1 = Math.sqrt(l1)
    const a2 = Math.sqrt(l2)
    const a3 = Math.sqrt(l3)
    let c1: Pt = p1
    let c2: Pt = p2
    if (a1 > 1e-6 && a2 > 1e-6) {
      const n = 1 / (3 * a1 * (a1 + a2))
      const k = 2 * l1 + 3 * a1 * a2 + l2
      c1 = [(-l2 * p0[0] + k * p1[0] + l1 * p2[0]) * n, (-l2 * p0[1] + k * p1[1] + l1 * p2[1]) * n]
    }
    if (a3 > 1e-6 && a2 > 1e-6) {
      const m = 1 / (3 * a3 * (a3 + a2))
      const k = 2 * l3 + 3 * a3 * a2 + l2
      c2 = [(l3 * p1[0] + k * p2[0] - l2 * p3[0]) * m, (l3 * p1[1] + k * p2[1] - l2 * p3[1]) * m]
    }
    out.push([p1, c1, c2, p2])
  }
  return out
}

export interface Curve {
  /** number of samples, `step` apart along the curve */
  n: number
  step: number
  length: number
  x: Float32Array
  y: Float32Array
  /** unit normal at each sample (to the left of the direction of travel) */
  nx: Float32Array
  ny: Float32Array
  /** the lowest point reached so far, at each sample: makes "drawn down to y" monotone */
  maxY: Float32Array
  minX: number
  maxX: number
  minY: number
  maxYAll: number
  /** arc length at each of the points the curve was built through */
  knots: Float64Array
}

/** Samples the smooth curve through `pts` every `step` pixels of its length. */
export function buildCurve(pts: Pt[], step = 1.5): Curve {
  // dense polyline first
  const dx: number[] = []
  const dy: number[] = []
  // index in the dense polyline of each input point
  const at = new Int32Array(Math.max(1, pts.length))
  if (pts.length === 1) {
    dx.push(pts[0][0])
    dy.push(pts[0][1])
  }
  let seg = 0
  for (const [p0, c1, c2, p1] of segments(pts)) {
    at[seg++] = Math.max(0, dx.length - 1)
    const est =
      Math.hypot(c1[0] - p0[0], c1[1] - p0[1]) + Math.hypot(c2[0] - c1[0], c2[1] - c1[1]) + Math.hypot(p1[0] - c2[0], p1[1] - c2[1])
    const m = Math.max(2, Math.ceil(est / 0.6))
    for (let j = dx.length ? 1 : 0; j <= m; j++) {
      const t = j / m
      const u = 1 - t
      const a = u * u * u
      const b = 3 * u * u * t
      const c = 3 * u * t * t
      const d = t * t * t
      dx.push(a * p0[0] + b * c1[0] + c * c2[0] + d * p1[0])
      dy.push(a * p0[1] + b * c1[1] + c * c2[1] + d * p1[1])
    }
  }
  if (pts.length > 1) at[pts.length - 1] = dx.length - 1
  // cumulative length
  const cum = new Float64Array(dx.length)
  for (let i = 1; i < dx.length; i++) cum[i] = cum[i - 1] + Math.hypot(dx[i] - dx[i - 1], dy[i] - dy[i - 1])
  const length = Math.max(step, cum[cum.length - 1] || 0)
  const knots = new Float64Array(at.length)
  for (let i = 0; i < at.length; i++) knots[i] = cum[at[i]]
  const n = Math.max(2, Math.floor(length / step) + 1)
  const x = new Float32Array(n)
  const y = new Float32Array(n)
  let j = 0
  for (let i = 0; i < n; i++) {
    const s = Math.min(length, i * step)
    while (j < cum.length - 2 && cum[j + 1] < s) j++
    const seg = cum[j + 1] - cum[j] || 1
    const t = Math.min(1, Math.max(0, (s - cum[j]) / seg))
    x[i] = dx[j] + (dx[Math.min(j + 1, dx.length - 1)] - dx[j]) * t
    y[i] = dy[j] + (dy[Math.min(j + 1, dy.length - 1)] - dy[j]) * t
  }
  const nx = new Float32Array(n)
  const ny = new Float32Array(n)
  const maxY = new Float32Array(n)
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let my = -Infinity
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 2)
    const b = Math.min(n - 1, i + 2)
    let tx = x[b] - x[a]
    let ty = y[b] - y[a]
    const l = Math.hypot(tx, ty) || 1
    tx /= l
    ty /= l
    nx[i] = -ty
    ny[i] = tx
    my = Math.max(my, y[i])
    maxY[i] = my
    minX = Math.min(minX, x[i])
    maxX = Math.max(maxX, x[i])
    minY = Math.min(minY, y[i])
  }
  return { n, step, length, x, y, nx, ny, maxY, minX, maxX, minY, maxYAll: my, knots }
}

/** Arc length at which the curve, drawn from its start, first reaches height y. */
export function lengthAtY(c: Curve, y: number) {
  const { maxY, n, step, length } = c
  if (y <= maxY[0]) return 0
  if (y >= maxY[n - 1]) return length
  let lo = 0
  let hi = n - 1
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1
    if (maxY[m] <= y) lo = m
    else hi = m
  }
  return lo * step
}

/** Arc length of the sample nearest (x, y). */
export function lengthNear(c: Curve, x: number, y: number) {
  let best = 0
  let bd = Infinity
  for (let i = 0; i < c.n; i++) {
    const d = (c.x[i] - x) ** 2 + (c.y[i] - y) ** 2
    if (d < bd) {
      bd = d
      best = i
    }
  }
  return best * c.step
}

/** Position and normal at arc length s. */
export function frameAt(c: Curve, s: number): [number, number, number, number] {
  const f = Math.min(c.n - 1, Math.max(0, s / c.step))
  const i = Math.floor(f)
  const j = Math.min(c.n - 1, i + 1)
  const t = f - i
  return [c.x[i] + (c.x[j] - c.x[i]) * t, c.y[i] + (c.y[j] - c.y[i]) * t, c.nx[i], c.ny[i]]
}

/** Points on a circular arc from angle `from` to `to` (radians, screen orientation), ends included. */
export function arcPts(cx: number, cy: number, r: number, from: number, to: number, n = 8): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
  }
  return out
}

/** Evenly spaced points along a straight run (ends excluded), so the curve fit keeps it straight. */
export function runPts(a: Pt, b: Pt, step = 140): Pt[] {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
  const out: Pt[] = []
  for (let i = 1; i < n; i++) out.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n])
  return out
}
