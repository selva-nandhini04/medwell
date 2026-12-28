import { clamp01, easeInOut, mulberry32, smooth } from './curve'

/*
 * Transformations: the thread becoming an object.
 *
 * Nothing fades in. Every object is built from fibres that leave the thread's frayed tip, fly
 * on their own curved paths and land as strokes of the object: thread-painting for the
 * photograph, satin stitches for the logo, wound coils for the trimester ring. Each stroke
 * that lands lays down the real object beneath it (its pixels revealed through the strokes'
 * coverage), so at every frame what you see is a believable stage of the object being made,
 * and once the last fibres land the object is complete and simply stays.
 */

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

/** Strokes in the object's own box, normalised (0..1), five points each. */
export interface Strokes {
  n: number
  /** n × 10: five (x, y) points per stroke */
  p: Float32Array
  /** colour bucket of each stroke */
  c: Uint16Array
  colours: string[]
  /** 0..1: when, in the formation, each stroke is laid */
  o: Float32Array
  /** n × 3 fixed randoms: flight bend, curl phase, spread at the tip */
  r: Float32Array
  /** coverage width of a landed stroke, as a fraction of the box width */
  cover: number
}

const THREAD = 'rgba(74,38,183,0.72)'

function bucketer() {
  const map = new Map<number, number>()
  const colours: string[] = []
  return {
    colours,
    of(r: number, g: number, b: number) {
      // 16 levels a channel is plenty for fine strokes
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
      let k = map.get(key)
      if (k === undefined) {
        k = colours.length
        map.set(key, k)
        colours.push(`rgb(${(r & 0xf0) + 8},${(g & 0xf0) + 8},${(b & 0xf0) + 8})`)
      }
      return k
    },
  }
}

/** Turns raw distances into an even 0..1 schedule (by rank), with a little randomness. */
function spreadOrder(list: { o: number }[], noise: number, rnd: () => number) {
  const idx = list.map((_, i) => i).sort((a, b) => list[a].o - list[b].o)
  const n = Math.max(1, list.length - 1)
  idx.forEach((i, rank) => {
    list[i].o = clamp01((rank / n) * (1 - noise) + rnd() * noise)
  })
}

function pack(list: { pts: number[]; col: number; o: number }[], colours: string[], cover: number, seed: number): Strokes {
  const n = list.length
  const p = new Float32Array(n * 10)
  const c = new Uint16Array(n)
  const o = new Float32Array(n)
  const r = new Float32Array(n * 3)
  const rnd = mulberry32(seed)
  list.forEach((s, i) => {
    p.set(s.pts, i * 10)
    c[i] = s.col
    o[i] = s.o
    r[i * 3] = rnd() - 0.5
    r[i * 3 + 1] = rnd() * 6.283
    r[i * 3 + 2] = rnd() - 0.5
  })
  return { n, p, c, colours, o, r, cover }
}

/**
 * Thread-painting strokes for a photograph: short strokes that follow the picture's own
 * structure (along its edges, across its smooth areas), each in the colour beneath it, laid
 * outward from the point where the thread touches the picture.
 */
export function paintStrokes(
  img: ImageData,
  opts: { spacing: number; inside: (u: number, v: number) => boolean; entry: [number, number]; seed: number },
): Strokes {
  const { width: w, height: h, data } = img
  const rnd = mulberry32(opts.seed)
  // flow field from the structure tensor, on a coarse grid
  const g = 3
  const gw = Math.ceil(w / g)
  const gh = Math.ceil(h / g)
  const lum = new Float32Array(gw * gh)
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      const o = (Math.min(h - 1, y * g) * w + Math.min(w - 1, x * g)) * 4
      lum[y * gw + x] = 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2]
    }
  const jxx = new Float32Array(gw * gh)
  const jxy = new Float32Array(gw * gh)
  const jyy = new Float32Array(gw * gh)
  const L = (x: number, y: number) => lum[Math.min(gh - 1, Math.max(0, y)) * gw + Math.min(gw - 1, Math.max(0, x))]
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      const gx = L(x + 1, y - 1) + 2 * L(x + 1, y) + L(x + 1, y + 1) - L(x - 1, y - 1) - 2 * L(x - 1, y) - L(x - 1, y + 1)
      const gy = L(x - 1, y + 1) + 2 * L(x, y + 1) + L(x + 1, y + 1) - L(x - 1, y - 1) - 2 * L(x, y - 1) - L(x + 1, y - 1)
      const k = y * gw + x
      jxx[k] = gx * gx
      jxy[k] = gx * gy
      jyy[k] = gy * gy
    }
  const blur = (a: Float32Array) => {
    const out = new Float32Array(a.length)
    const R = 3
    for (let y = 0; y < gh; y++)
      for (let x = 0; x < gw; x++) {
        let s = 0
        let c = 0
        for (let yy = Math.max(0, y - R); yy <= Math.min(gh - 1, y + R); yy++)
          for (let xx = Math.max(0, x - R); xx <= Math.min(gw - 1, x + R); xx++) {
            s += a[yy * gw + xx]
            c++
          }
        out[y * gw + x] = s / c
      }
    return out
  }
  const bxx = blur(jxx)
  const bxy = blur(jxy)
  const byy = blur(jyy)
  // in smooth areas, strokes lie on a gentle diagonal, like brushed silk
  const calm = -0.62
  const flow = (x: number, y: number): [number, number] => {
    const cx = Math.min(gw - 1, Math.max(0, Math.round(x / g)))
    const cy = Math.min(gh - 1, Math.max(0, Math.round(y / g)))
    const k = cy * gw + cx
    const a = bxx[k]
    const b = bxy[k]
    const d = byy[k]
    const tr = a + d
    const coh = tr > 1e-3 ? Math.sqrt((a - d) ** 2 + 4 * b * b) / tr : 0
    const edge = 0.5 * Math.atan2(2 * b, a - d) + Math.PI / 2 // along the edge
    const strength = smooth(0.12, 0.55, coh) * smooth(40, 900, tr)
    const ex = Math.cos(edge)
    const ey = Math.sin(edge)
    const cx2 = Math.cos(calm)
    const cy2 = Math.sin(calm)
    // blend the two directions as axes (sign-free)
    const sgn = ex * cx2 + ey * cy2 < 0 ? -1 : 1
    const vx = cx2 * (1 - strength) + ex * sgn * strength
    const vy = cy2 * (1 - strength) + ey * sgn * strength
    const l = Math.hypot(vx, vy) || 1
    return [vx / l, vy / l]
  }
  const B = bucketer()
  const list: { pts: number[]; col: number; o: number }[] = []
  const sp = opts.spacing
  const maxD = Math.hypot(w, h)
  const [eu, ev] = opts.entry
  for (let y = sp * 0.5; y < h; y += sp)
    for (let x = sp * 0.5; x < w; x += sp) {
      const sx = x + (rnd() - 0.5) * sp * 0.9
      const sy = y + (rnd() - 0.5) * sp * 0.9
      if (!opts.inside(sx / w, sy / h)) continue
      const len = sp * (1.7 + 1.4 * rnd())
      const pts: number[] = new Array(10)
      pts[4] = sx
      pts[5] = sy
      for (const dir of [1, -1]) {
        let px = sx
        let py = sy
        let [vx, vy] = flow(px, py)
        vx *= dir
        vy *= dir
        for (let k = 1; k <= 2; k++) {
          const [fx, fy] = flow(px, py)
          const s = fx * vx + fy * vy < 0 ? -1 : 1
          vx = fx * s
          vy = fy * s
          px += (vx * len) / 4
          py += (vy * len) / 4
          const idx = dir > 0 ? 2 + k : 2 - k
          pts[idx * 2] = px
          pts[idx * 2 + 1] = py
        }
      }
      const o = (Math.min(h - 1, Math.max(0, Math.round(sy))) * w + Math.min(w - 1, Math.max(0, Math.round(sx)))) * 4
      const col = B.of(data[o], data[o + 1], data[o + 2])
      for (let k = 0; k < 10; k += 2) {
        pts[k] /= w
        pts[k + 1] /= h
      }
      list.push({ pts, col, o: Math.hypot(sx - eu * w, sy - ev * h) / maxD })
    }
  spreadOrder(list, 0.14, rnd)
  return pack(list, B.colours, (sp * 1.45) / w, opts.seed + 1)
}

/**
 * Satin stitches for a flat graphic (the logo): parallel stitches across every shape, at an
 * angle, in the shape's own colour, embroidered outward from where the thread arrives.
 */
export function stitchStrokes(
  img: ImageData,
  opts: {
    spacing: number
    angle: number
    maxLen: number
    start: [number, number]
    seed: number
    /**
     * When each stroke is laid, 0..1, from its middle (u, v in the box, 0..1); used as given, not
     * spread by rank, so a formation can keep pace with something else (a pen drawing the mark)
     */
    order?: (u: number, v: number) => number
  },
): Strokes {
  const { width: w, height: h, data } = img
  const rnd = mulberry32(opts.seed)
  const ax = Math.cos(opts.angle)
  const ay = Math.sin(opts.angle)
  const px = -ay
  const py = ax
  const cx = w / 2
  const cy = h / 2
  const half = Math.hypot(w, h) / 2
  const B = bucketer()
  const list: { pts: number[]; col: number; o: number }[] = []
  const alpha = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return 0
    return data[((y | 0) * w + (x | 0)) * 4 + 3]
  }
  const [su, sv] = opts.start
  const maxD = Math.hypot(w, h)
  let row = 0
  for (let off = -half; off <= half; off += opts.spacing, row++) {
    // where the current run of ink began (t runs negative too, so no sentinel value will do)
    let run = 0
    let inRun = false
    for (let t = -half; t <= half + 1; t += 1) {
      const x = cx + px * off + ax * t
      const y = cy + py * off + ay * t
      const ink = alpha(x, y) > 110
      if (ink && !inRun) {
        run = t
        inRun = true
      }
      if ((!ink || t > half) && inRun) {
        const a = run
        const b = t - 1
        inRun = false
        if (b - a < 1.5) continue
        // long runs are split, staggered row to row, as in long-and-short satin stitch
        const pieces = Math.max(1, Math.ceil((b - a) / opts.maxLen))
        const stagger = (row % 2) * 0.5
        const cuts = [a]
        for (let k = 1; k < pieces; k++) cuts.push(a + ((b - a) * (k - stagger * (k === 1 ? 1 : 0))) / pieces)
        cuts.push(b)
        for (let k = 0; k < cuts.length - 1; k++) {
          const t0 = cuts[k]
          const t1 = cuts[k + 1]
          if (t1 - t0 < 1) continue
          const pts: number[] = []
          for (let j = 0; j < 5; j++) {
            const tt = t0 + ((t1 - t0) * j) / 4
            pts.push((cx + px * off + ax * tt) / w, (cy + py * off + ay * tt) / h)
          }
          const mt = (t0 + t1) / 2
          const mx = Math.round(cx + px * off + ax * mt)
          const my = Math.round(cy + py * off + ay * mt)
          const o = (Math.min(h - 1, Math.max(0, my)) * w + Math.min(w - 1, Math.max(0, mx))) * 4
          const col = B.of(data[o], data[o + 1], data[o + 2])
          const when = opts.order
            ? clamp01(opts.order((cx + px * off + ax * mt) / w, (cy + py * off + ay * mt) / h) + (rnd() - 0.5) * 0.012)
            : Math.hypot(mx - su * w, my - sv * h) / maxD
          list.push({ pts, col, o: when })
        }
      }
    }
  }
  if (!opts.order) spreadOrder(list, 0.1, rnd)
  return pack(list, B.colours, (opts.spacing * 1.9) / w, opts.seed + 1)
}

/**
 * Coils wound around a band (the trimester ring): slanted wraps across the band's height,
 * laid from one end of its front to the other. `band(u)` gives, for u along the front
 * (0 = the end the thread arrives at), the band's top and bottom points, normalised to the box.
 */
export function coilStrokes(count: number, band: (u: number) => [number, number, number, number], seed: number): Strokes {
  const rnd = mulberry32(seed)
  const colours = ['rgb(74,38,183)', 'rgb(112,80,226)', 'rgb(58,28,150)']
  const list: { pts: number[]; col: number; o: number }[] = []
  for (let j = 0; j < count; j++) {
    const u = (j + 0.5) / count
    const [tx, ty, , ] = band(u)
    const [, , bx, by] = band(Math.min(1, u + 0.6 / count))
    const pts: number[] = []
    for (let k = 0; k < 5; k++) {
      const f = k / 4
      pts.push(tx + (bx - tx) * f, ty + (by - ty) * f)
    }
    list.push({ pts, col: j % 3, o: clamp01(u * 0.94 + rnd() * 0.06) })
  }
  return pack(list, colours, 0, seed + 1)
}

export interface Source {
  x: number
  y: number
  nx: number
  ny: number
}

export interface FormOptions {
  /** how much of the formation each fibre's flight takes */
  flight?: number
  /** alpha of landed strokes while the object is forming; they fade as it completes */
  landed?: number
  /** alpha landed strokes keep for good (traces of the thread in the object) */
  keep?: number
  /** fibre width */
  width?: number
  /** how far a fibre's flight bows out to the side, as a share of the distance it flies */
  bend?: number
  /** how much a flying fibre sags under its own weight, as a share of the distance */
  sag?: number
  /** landed strokes are drawn as laid thread: a soft shadow on one side, a sheen on the other */
  texture?: boolean
  /** width of the laid threads (0: the fibre width) */
  thread?: number
  /** the longest a fibre in flight is seen, in px (its streak) */
  streak?: number
  /** a custom flight path (box coordinates), for fibres that travel along something */
  via?: (i: number, t: number, sx: number, sy: number, ex: number, ey: number) => [number, number]
}

const SHADE = 'rgba(28,14,60,0.24)'
const SHEEN = 'rgba(255,255,255,0.3)'
// light from the upper left, as on the thread
const LX = -0.55
const LY = -0.83

/** The fibres of a formation, drawn at progress k (0..1). */
export class Formation {
  readonly s: Strokes
  private o: Required<Omit<FormOptions, 'via'>> & Pick<FormOptions, 'via'>
  constructor(strokes: Strokes, opts: FormOptions = {}) {
    this.s = strokes
    this.o = { flight: 0.16, landed: 0.85, keep: 0, width: 0.75, bend: 0.7, sag: 0.08, texture: false, thread: 0, streak: 64, ...opts }
  }

  /** progress of stroke i: 0 still in the thread, 1 landed */
  t(i: number, k: number) {
    const f = this.o.flight
    return clamp01((k - this.s.o[i] * (1 - f)) / f)
  }

  /** alpha of the landed strokes at progress k: they give way to the object as it completes */
  landedAlpha(k: number) {
    const o = this.o
    return k >= 1 ? o.keep : o.keep + (o.landed - o.keep) * (1 - smooth(0.8, 0.985, k))
  }

  /** Adds landed stroke i to the paths, at origin (x, y) and size (w, h): as laid thread, with
   *  a lit thread on the side toward the light and a shadowed one on the other */
  private landed(i: number, x: number, y: number, w: number, h: number, base: Path2D, sheen: Path2D | null, shade: Path2D | null) {
    const s = this.s
    const b = i * 10
    base.moveTo(x + s.p[b] * w, y + s.p[b + 1] * h)
    for (let j = 2; j < 10; j += 2) base.lineTo(x + s.p[b + j] * w, y + s.p[b + j + 1] * h)
    if (!sheen || !shade) return
    const dx = (s.p[b + 8] - s.p[b]) * w
    const dy = (s.p[b + 9] - s.p[b + 1]) * h
    const l = Math.hypot(dx, dy) || 1
    let nx = -dy / l
    let ny = dx / l
    if (nx * LX + ny * LY < 0) {
      nx = -nx
      ny = -ny
    }
    const off = (s.cover * w) / 3.2
    const q = 0.12 * (s.r[i * 3] + 0.5) // the side threads are a little shorter
    for (const [path, sg] of [
      [sheen, 1],
      [shade, -1],
    ] as const) {
      const x0 = s.p[b] + (s.p[b + 8] - s.p[b]) * q
      const y0 = s.p[b + 1] + (s.p[b + 9] - s.p[b + 1]) * q
      path.moveTo(x + x0 * w + nx * off * sg, y + y0 * h + ny * off * sg)
      for (let j = 2; j < 8; j += 2) path.lineTo(x + s.p[b + j] * w + nx * off * sg, y + s.p[b + j + 1] * h + ny * off * sg)
      const x1 = s.p[b + 8] - (s.p[b + 8] - s.p[b]) * q
      const y1 = s.p[b + 9] - (s.p[b + 9] - s.p[b + 1]) * q
      path.lineTo(x + x1 * w + nx * off * sg, y + y1 * h + ny * off * sg)
    }
  }

  /** Strokes the landed paths gathered for one batch. */
  private strokeLanded(ctx: CanvasRenderingContext2D, byColour: Map<number, Path2D>, sheen: Path2D | null, shade: Path2D | null, alpha: number) {
    const o = this.o
    const tw = o.thread || o.width
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.globalAlpha = alpha
    if (shade) {
      ctx.strokeStyle = SHADE
      ctx.lineWidth = tw
      ctx.stroke(shade)
    }
    ctx.lineWidth = o.texture ? tw : o.width
    for (const [c, p] of byColour) {
      ctx.strokeStyle = this.s.colours[c]
      ctx.stroke(p)
    }
    if (sheen) {
      ctx.strokeStyle = SHEEN
      ctx.lineWidth = tw * 0.8
      ctx.stroke(sheen)
    }
    ctx.globalAlpha = 1
  }

  /**
   * Lays down what arrives between progress k0 and k (k0 < k) on two canvases that keep what
   * they hold, in the box's own coordinates (0..w, 0..h): on `mctx` each stroke's patch of the
   * object, laid as its fibre arrives (the mask the object shows through), and on `lctx` the
   * stroke itself, as laid thread, once it has landed. Each stroke is drawn once, so a frame
   * costs what changed in it, not everything already there.
   */
  lay(mctx: CanvasRenderingContext2D, lctx: CanvasRenderingContext2D, k0: number, k: number, w: number, h: number) {
    const s = this.s
    const patches = new Path2D()
    let patchAny = false
    const byColour = new Map<number, Path2D>()
    const sheen = this.o.texture ? new Path2D() : null
    const shade = this.o.texture ? new Path2D() : null
    for (let i = 0; i < s.n; i++) {
      const t1 = this.t(i, k)
      if (t1 < 0.9) continue
      const t0 = this.t(i, k0)
      const b = i * 10
      if (t0 < 0.9) {
        patches.moveTo(s.p[b] * w, s.p[b + 1] * h)
        for (let j = 2; j < 10; j += 2) patches.lineTo(s.p[b + j] * w, s.p[b + j + 1] * h)
        patchAny = true
      }
      if (t1 >= 1 && t0 < 1) {
        let base = byColour.get(s.c[i])
        if (!base) byColour.set(s.c[i], (base = new Path2D()))
        this.landed(i, 0, 0, w, h, base, sheen, shade)
      }
    }
    if (patchAny) {
      mctx.lineCap = 'round'
      mctx.lineJoin = 'round'
      mctx.strokeStyle = '#000'
      mctx.lineWidth = s.cover * w
      mctx.stroke(patches)
    }
    if (byColour.size) this.strokeLanded(lctx, byColour, sheen, shade, 1)
  }

  /**
   * Draws the fibres in flight from the thread's tip, and those landing. With `withLanded`, the
   * landed strokes too (for a formation small enough to draw whole every frame); otherwise
   * they are on the canvas `lay` keeps.
   */
  draw(ctx: CanvasRenderingContext2D, k: number, box: Box, src: Source, withLanded = true) {
    const s = this.s
    const o = this.o
    if (k <= 0) return
    const landedA = this.landedAlpha(k)
    const byColour = new Map<number, Path2D>()
    const landing = new Map<number, Path2D>()
    const flying = new Path2D()
    const sheen = o.texture && withLanded ? new Path2D() : null
    const shade = o.texture && withLanded ? new Path2D() : null
    let flyingAny = false
    const BL = box.left
    const BT = box.top
    const BW = box.width
    const BH = box.height
    const tmp: [number, number][] = [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
    ]
    for (let i = 0; i < s.n; i++) {
      const t = this.t(i, k)
      if (t <= 0) continue
      const b = i * 10
      if (t >= 1) {
        if (!withLanded || landedA < 0.01) continue
        let base = byColour.get(s.c[i])
        if (!base) byColour.set(s.c[i], (base = new Path2D()))
        this.landed(i, BL, BT, BW, BH, base, sheen, shade)
        continue
      }
      // in flight: a short fibre streaming along its own curved path. Fibres bound the same way
      // leave the tip together, as one strand, and part as they near where they land
      const mx = BL + s.p[b + 4] * BW
      const my = BT + s.p[b + 5] * BH
      const spread = s.r[i * 3 + 2] * o.width * 6
      const sx = src.x + src.nx * spread
      const sy = src.y + src.ny * spread
      const dx = mx - sx
      const dy = my - sy
      const dist = Math.hypot(dx, dy) || 1
      const e = easeInOut(t)
      const head = Math.min(1, e * 1.12)
      const tail = Math.max(0, head - Math.min(0.22, o.streak / dist) - Math.min(0.06, (o.streak * 0.3) / dist) * (1 - t))
      const ang = Math.atan2(dy, dx)
      const sector = Math.round(ang / 0.24)
      const sa = sector * 0.24 + Math.sin(sector * 12.9898) * 0.05
      const reach = dist * (0.5 + 0.08 * Math.sin(sector * 4.1))
      const bend = (Math.sin(sector * 7.31) * 0.6 + s.r[i * 3] * 0.4) * o.bend
      const cx = sx + Math.cos(sa) * reach - Math.sin(sa) * dist * bend * 0.3
      const cy = sy + Math.sin(sa) * reach + Math.cos(sa) * dist * bend * 0.3 + dist * o.sag
      const curl = s.r[i * 3 + 1]
      const land = smooth(0.72, 1, t)
      for (let j = 0; j < 5; j++) {
        const tau = tail + ((head - tail) * j) / 4
        let x: number
        let y: number
        if (o.via) [x, y] = o.via(i, tau, sx, sy, mx, my)
        else {
          const u = 1 - tau
          x = u * u * sx + 2 * u * tau * cx + tau * tau * mx
          y = u * u * sy + 2 * u * tau * cy + tau * tau * my
        }
        const wob = Math.sin(tau * 9 + curl) * 2.2 * (1 - land)
        x += (-dy / dist) * wob
        y += (dx / dist) * wob
        const fx = BL + s.p[b + j * 2] * BW
        const fy = BT + s.p[b + j * 2 + 1] * BH
        tmp[j][0] = x + (fx - x) * land
        tmp[j][1] = y + (fy - y) * land
      }
      // a fibre about to land takes on the colour of the stroke it becomes
      let p: Path2D
      if (land < 0.4) {
        p = flying
        flyingAny = true
      } else {
        const q = landing.get(s.c[i])
        if (q) p = q
        else landing.set(s.c[i], (p = new Path2D()))
      }
      p.moveTo(tmp[0][0], tmp[0][1])
      for (let j = 1; j < 5; j++) p.lineTo(tmp[j][0], tmp[j][1])
    }
    if (byColour.size) this.strokeLanded(ctx, byColour, sheen, shade, landedA)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    if (flyingAny) {
      ctx.lineWidth = o.width
      ctx.strokeStyle = THREAD
      ctx.stroke(flying)
    }
    if (landing.size) {
      ctx.globalAlpha = Math.max(0.0001, landedA)
      ctx.lineWidth = o.texture ? o.thread || o.width : o.width
      for (const [c, q] of landing) {
        ctx.strokeStyle = s.colours[c]
        ctx.stroke(q)
      }
      ctx.globalAlpha = 1
    }
  }
}
