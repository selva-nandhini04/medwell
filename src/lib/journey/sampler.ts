import type { SourceImage } from './sources'

export interface ShapeSamples {
  /** x, y in the source image's pixel space, interleaved */
  pts: Float32Array
  /** 0..1 brightness of the source at each point (drives particle brightness) */
  lum: Float32Array
  /** 0..1 local contrast (contours, creases, outlines) */
  edge: Float32Array
  count: number
  /** brightness-weighted centre of the samples */
  cx: number
  cy: number
}

/** Small deterministic PRNG so the forms are identical on every visit. */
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

/**
 * Samples an image into particles (in the spirit of React Bits "Particle Image"):
 * acceptance = brightness^gamma blended with local contrast, so the form reads through
 * shading and contours rather than as a flat silhouette.
 */
export function sampleImage(
  img: SourceImage,
  o: { count: number; gamma: number; edge: number; seed: number },
): ShapeSamples {
  const { data, width: w, height: h } = img
  const L = (x: number, y: number) =>
    x < 0 || y < 0 || x >= w || y >= h ? 0 : (data[(y * w + x) * 4] * 0.299 + data[(y * w + x) * 4 + 1] * 0.587 + data[(y * w + x) * 4 + 2] * 0.114) / 255

  const rnd = mulberry32(o.seed)
  const pts = new Float32Array(o.count * 2)
  const lum = new Float32Array(o.count)
  const edge = new Float32Array(o.count)
  let n = 0
  let guard = 0
  let sx = 0
  let sy = 0
  let sw = 0
  while (n < o.count && guard++ < o.count * 400) {
    const fx = rnd() * w
    const fy = rnd() * h
    const x = fx | 0
    const y = fy | 0
    const l = L(x, y)
    if (l < 0.03) continue
    const gx = L(x + 1, y) - L(x - 1, y)
    const gy = L(x, y + 1) - L(x, y - 1)
    const g = Math.min(1, Math.hypot(gx, gy) * 4)
    const p = Math.pow(l, o.gamma) * (1 - o.edge * 0.5) + g * o.edge * 0.5
    if (rnd() > p) continue
    pts[n * 2] = fx
    pts[n * 2 + 1] = fy
    lum[n] = l
    edge[n] = g
    sx += fx * l
    sy += fy * l
    sw += l
    n++
  }
  return { pts, lum, edge, count: n, cx: sx / (sw || 1), cy: sy / (sw || 1) }
}
