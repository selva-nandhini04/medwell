import { mulberry32, smooth, type Curve } from './curve'

/*
 * A physical thread, drawn on a 2D canvas.
 *
 * Real sewing thread is a few plies twisted together, each ply a bundle of fibres twisted the
 * other way. Seen from the side, every turn of a ply shows as a short diagonal lobe across the
 * thread, lit on its crown and dark in the grooves between plies; finer fibres run across each
 * lobe at a slightly different angle; and the surface is hairy, with short flyaway fibres, the
 * odd long one, and a little lint. This renderer builds exactly that, once, along a curve:
 *
 *   contact shadow · groove · 3 plies of lobes (base, fibres, highlight, sheen) · hairs · lint
 *
 * and draws any part of it, up to any point, with a frayed, slightly unravelled tip.
 */

const LIGHT_X = -0.55 // light from the upper left
const LIGHT_Y = -0.83
const PLY = ['#4a26b7', '#5833ce', '#3f1fa3']
const GROOVE = '#22105a'
const HIGHLIGHT = 'rgba(150,120,246,0.85)'
const SHEEN = 'rgba(242,236,255,0.55)'
const FIBRE_DARK = 'rgba(34,15,92,0.5)'
const FIBRE_LIGHT = 'rgba(180,156,255,0.45)'
const HAIRS = ['rgba(96,66,204,0.5)', 'rgba(162,140,240,0.42)']
const LINT = 'rgba(150,128,236,0.42)'
const SHADOW_SOFT = 'rgba(33,18,80,0.07)'
const SHADOW_CONTACT = 'rgba(33,18,80,0.15)'

const Q = 30 // floats per lobe: five quadratic curves (start, control, end)

export interface ThreadOptions {
  /** diameter, in CSS pixels */
  d: number
  /** length of one full turn of a ply */
  pitch: number
  seed: number
  /** average distance between flyaway fibres */
  hairEvery?: number
}

export interface DrawOptions {
  /** draw only what falls in this box (curve coordinates) */
  clip: [number, number, number, number]
  /** how loose the tip is: 0 a clean frayed end, 1 fully unravelling (fibres leaving it) */
  unravel?: number
  /**
   * how frayed the tip is, 0 (a closed end) to 1 (a free, frayed end). By default a tip short of
   * the curve's end is free and the curve's own end is closed.
   */
  tipFray?: number
  /** the thread's very first end is free (frayed) rather than joined to another piece */
  freeStart?: boolean
}

export class FibreThread {
  readonly c: Curve
  readonly d: number
  readonly pitch: number
  private nLobes = 0
  private ls: Float32Array // lobe centre, as arc length
  private lp: Uint8Array // ply
  private lw: Uint8Array // width class
  private lq: Float32Array
  private nHairs = 0
  private hs: Float32Array
  private hq: Float32Array
  private hk: Uint8Array // colour + width class
  private nLint = 0
  private ts: Float32Array
  private tq: Float32Array
  private jA: number
  private jB: number
  private frayR: Float32Array // fixed randoms for the frayed ends

  constructor(curve: Curve, o: ThreadOptions) {
    this.c = curve
    this.d = o.d
    this.pitch = o.pitch
    const rnd = mulberry32(o.seed)
    this.jA = rnd() * 6.283
    this.jB = rnd() * 6.283
    const d = o.d
    const lam = o.pitch
    const L = curve.length
    const rp = 0.27 * d

    // ---- lobes: one per ply per turn, where the ply comes round to the front
    const maxLobes = Math.ceil((L / lam) * 3) + 6
    this.ls = new Float32Array(maxLobes)
    this.lp = new Uint8Array(maxLobes)
    this.lw = new Uint8Array(maxLobes)
    this.lq = new Float32Array(maxLobes * Q)
    const order: { s: number; p: number }[] = []
    for (let p = 0; p < 3; p++) {
      const psi = (p / 3) * lam
      for (let s = psi + lam / 4; s < L - lam / 4; s += lam) order.push({ s: s - this.jitter(s) * (lam / 6.283), p })
    }
    order.sort((a, b) => a.s - b.s)
    const at = (s: number, off: number, out: number[], k: number) => {
      const f = Math.min(curve.n - 1, Math.max(0, s / curve.step))
      const i = Math.floor(f)
      const j = Math.min(curve.n - 1, i + 1)
      const t = f - i
      const x = curve.x[i] + (curve.x[j] - curve.x[i]) * t
      const y = curve.y[i] + (curve.y[j] - curve.y[i]) * t
      out[k] = x + curve.nx[i] * off
      out[k + 1] = y + curve.ny[i] * off
    }
    const tmp = new Array<number>(6)
    const quad = (base: number, sa: number, oa: number, sm: number, om: number, sb: number, ob: number, lx: number, ly: number) => {
      at(sa, oa, tmp, 0)
      at(sm, om, tmp, 2)
      at(sb, ob, tmp, 4)
      const q = this.lq
      q[base] = tmp[0] + lx
      q[base + 1] = tmp[1] + ly
      // control point that makes the curve pass through the middle point
      q[base + 2] = 2 * tmp[2] - (tmp[0] + tmp[4]) / 2 + lx
      q[base + 3] = 2 * tmp[3] - (tmp[1] + tmp[5]) / 2 + ly
      q[base + 4] = tmp[4] + lx
      q[base + 5] = tmp[5] + ly
    }
    for (const { s, p } of order) {
      if (s < lam / 4 || s > L - lam / 4) continue
      const n = this.nLobes++
      const w = this.widthAt(s)
      const r = rp * w
      const i = Math.min(curve.n - 1, Math.max(0, Math.round(s / curve.step)))
      const nx = curve.nx[i]
      const ny = curve.ny[i]
      const sg = nx * LIGHT_X + ny * LIGHT_Y > 0 ? 1 : -1
      const hx = nx * sg * d
      const hy = ny * sg * d
      const b = n * Q
      quad(b, s - lam / 4, -0.95 * r, s, 0, s + lam / 4, 0.95 * r, 0, 0) // the lobe
      quad(b + 6, s - lam * 0.21, -0.86 * r, s - lam * 0.04, 0.08 * r, s + lam * 0.12, 0.78 * r, 0, 0) // fibre
      quad(b + 12, s - lam * 0.12, -0.78 * r, s + lam * 0.04, -0.08 * r, s + lam * 0.21, 0.86 * r, 0, 0) // fibre
      quad(b + 18, s - lam * 0.15, -0.6 * r, s, 0, s + lam * 0.15, 0.6 * r, hx * 0.07, hy * 0.07) // highlight
      quad(b + 24, s - lam * 0.07, -0.3 * r, s, 0, s + lam * 0.07, 0.3 * r, hx * 0.12, hy * 0.12) // sheen
      this.ls[n] = s
      this.lp[n] = p
      this.lw[n] = w < 0.97 ? 0 : w < 1.03 ? 1 : 2
    }

    // ---- flyaway fibres: mostly short and close, now and then a long one
    const every = o.hairEvery ?? 9
    const maxHairs = Math.ceil(L / (every * 0.35)) + 4
    this.hs = new Float32Array(maxHairs)
    this.hq = new Float32Array(maxHairs * 6)
    this.hk = new Uint8Array(maxHairs)
    for (let s = rnd() * every; s < L - 2 && this.nHairs < maxHairs; s += every * (0.35 + 1.3 * rnd())) {
      const i = Math.min(curve.n - 1, Math.round(s / curve.step))
      const nx = curve.nx[i]
      const ny = curve.ny[i]
      const tx = ny
      const ty = -nx
      const side = rnd() < 0.5 ? -1 : 1
      const bx = curve.x[i] + nx * side * 0.42 * d
      const by = curve.y[i] + ny * side * 0.42 * d
      const long = rnd() < 0.045
      const len = long ? d * (3.2 + 4.5 * rnd()) : d * (0.45 + 2 * rnd() ** 2)
      const along = rnd() < 0.5 ? 1 : -1
      const beta = 0.25 + 0.95 * rnd()
      const dx = tx * along * Math.cos(beta) + nx * side * Math.sin(beta)
      const dy = ty * along * Math.cos(beta) + ny * side * Math.sin(beta)
      const px = -dy
      const py = dx
      const curl = rnd() - 0.5
      const h = this.nHairs++
      this.hs[h] = s
      const q = h * 6
      this.hq[q] = bx
      this.hq[q + 1] = by
      this.hq[q + 2] = bx + dx * len * 0.55 + px * len * curl * 0.8
      this.hq[q + 3] = by + dy * len * 0.55 + py * len * curl * 0.8
      this.hq[q + 4] = bx + dx * len + px * len * curl * 0.35
      this.hq[q + 5] = by + dy * len + py * len * curl * 0.35
      this.hk[h] = (rnd() < 0.62 ? 0 : 1) | (long || rnd() < 0.5 ? 0 : 2)
    }

    // ---- lint: a tiny fluff caught on the thread every so often
    const maxLint = Math.ceil(L / 240) + 2
    this.ts = new Float32Array(maxLint)
    this.tq = new Float32Array(maxLint * 26)
    for (let s = 120 + rnd() * 200; s < L - 20 && this.nLint < maxLint; s += 240 + rnd() * 260) {
      const i = Math.min(curve.n - 1, Math.round(s / curve.step))
      const side = rnd() < 0.5 ? -1 : 1
      const cx = curve.x[i] + curve.nx[i] * side * 0.55 * d
      const cy = curve.y[i] + curve.ny[i] * side * 0.55 * d
      const k = this.nLint++
      this.ts[k] = s
      const q = k * 26
      this.tq[q] = cx
      this.tq[q + 1] = cy
      for (let j = 0; j < 4; j++) {
        const a = rnd() * 6.283
        const len = d * (0.4 + 0.6 * rnd())
        const b = q + 2 + j * 6
        this.tq[b] = cx
        this.tq[b + 1] = cy
        this.tq[b + 2] = cx + Math.cos(a + 0.6) * len * 0.6
        this.tq[b + 3] = cy + Math.sin(a + 0.6) * len * 0.6
        this.tq[b + 4] = cx + Math.cos(a) * len
        this.tq[b + 5] = cy + Math.sin(a) * len
      }
    }

    this.frayR = new Float32Array(36)
    for (let i = 0; i < 36; i++) this.frayR[i] = rnd()
  }

  private jitter(s: number) {
    return 0.35 * Math.sin(s / 53 + this.jA) + 0.18 * Math.sin(s / 17 + this.jB)
  }
  private widthAt(s: number) {
    return 1 + 0.08 * Math.sin(s / 31 + this.jB) + 0.05 * Math.sin(s / 7.3 + this.jA)
  }

  /** Draws the thread from its start to arc length `tip`. */
  draw(ctx: CanvasRenderingContext2D, tip: number, o: DrawOptions) {
    const c = this.c
    const d = this.d
    tip = Math.min(c.length, tip)
    if (tip < 1.5) return
    const [x0, y0, x1, y1] = o.clip
    const m = 16
    if (c.maxX < x0 - m || c.minX > x1 + m || c.maxYAll < y0 - m || c.minY > y1 + m) return
    const inside = (x: number, y: number) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m
    const unravel = o.unravel ?? 0
    // the tip is a free end (still being drawn, or let loose)
    const tipFray = Math.max(0, Math.min(1, o.tipFray ?? (tip < c.length - 0.5 ? 1 : 0)))
    const open = tipFray > 0.01
    const fray = open ? (7 + 26 * unravel) * tipFray : 0
    const startFray = o.freeStart ? 7 : 0

    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    // ---- the axis, for the shadows and the groove
    const iTip = Math.floor((tip - fray * 0.55) / c.step)
    const iStart = Math.ceil((startFray * 0.55) / c.step)
    const axis = new Path2D()
    let pen = false
    let any = false
    for (let i = iStart; i <= iTip; i++) {
      const x = c.x[i]
      const y = c.y[i]
      if (inside(x, y)) {
        if (pen) axis.lineTo(x, y)
        else axis.moveTo(x, y)
        pen = true
        any = true
      } else pen = false
    }
    if (any) {
      ctx.save()
      ctx.translate(1.3, 2.8)
      ctx.strokeStyle = SHADOW_SOFT
      ctx.lineWidth = d * 2.3
      ctx.stroke(axis)
      ctx.restore()
      ctx.save()
      ctx.translate(0.5, 1.2)
      ctx.strokeStyle = SHADOW_CONTACT
      ctx.lineWidth = d * 1.05
      ctx.stroke(axis)
      ctx.restore()
      ctx.strokeStyle = GROOVE
      ctx.lineWidth = d * 0.9
      ctx.stroke(axis)
    }

    // ---- the plies
    const base = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(() => new Path2D())
    const fibD = new Path2D()
    const fibL = new Path2D()
    const hi = new Path2D()
    const sheen = new Path2D()
    const q = this.lq
    const lam = this.pitch
    const end = tip - fray - lam * 0.25
    const begin = startFray + lam * 0.25
    let drew = false
    for (let n = 0; n < this.nLobes; n++) {
      const s = this.ls[n]
      if (s > end) break
      if (s < begin) continue
      const b = n * Q
      const mx = q[b + 2]
      const my = q[b + 3]
      if (!inside(mx, my)) continue
      drew = true
      const path = base[this.lp[n] * 3 + this.lw[n]]
      path.moveTo(q[b], q[b + 1])
      path.quadraticCurveTo(mx, my, q[b + 4], q[b + 5])
      fibD.moveTo(q[b + 6], q[b + 7])
      fibD.quadraticCurveTo(q[b + 8], q[b + 9], q[b + 10], q[b + 11])
      fibL.moveTo(q[b + 12], q[b + 13])
      fibL.quadraticCurveTo(q[b + 14], q[b + 15], q[b + 16], q[b + 17])
      hi.moveTo(q[b + 18], q[b + 19])
      hi.quadraticCurveTo(q[b + 20], q[b + 21], q[b + 22], q[b + 23])
      sheen.moveTo(q[b + 24], q[b + 25])
      sheen.quadraticCurveTo(q[b + 26], q[b + 27], q[b + 28], q[b + 29])
    }
    if (drew) {
      const widths = [0.47, 0.52, 0.57]
      for (let p = 0; p < 3; p++)
        for (let w = 0; w < 3; w++) {
          ctx.strokeStyle = PLY[p]
          ctx.lineWidth = d * widths[w]
          ctx.stroke(base[p * 3 + w])
        }
      ctx.lineWidth = Math.max(0.3, d * 0.085)
      ctx.strokeStyle = FIBRE_DARK
      ctx.stroke(fibD)
      ctx.strokeStyle = FIBRE_LIGHT
      ctx.stroke(fibL)
      ctx.strokeStyle = HIGHLIGHT
      ctx.lineWidth = d * 0.22
      ctx.stroke(hi)
      ctx.strokeStyle = SHEEN
      ctx.lineWidth = d * 0.1
      ctx.stroke(sheen)
    }

    // ---- flyaway fibres and lint
    const hairs = [new Path2D(), new Path2D(), new Path2D(), new Path2D()]
    let hairsAny = false
    for (let h = 0; h < this.nHairs; h++) {
      const s = this.hs[h]
      if (s > tip - 1.5) break
      if (s < startFray) continue
      const b = h * 6
      if (!inside(this.hq[b], this.hq[b + 1])) continue
      hairsAny = true
      const p = hairs[this.hk[h]]
      p.moveTo(this.hq[b], this.hq[b + 1])
      p.quadraticCurveTo(this.hq[b + 2], this.hq[b + 3], this.hq[b + 4], this.hq[b + 5])
    }
    if (hairsAny) {
      for (let k = 0; k < 4; k++) {
        ctx.strokeStyle = HAIRS[k & 1]
        ctx.lineWidth = k & 2 ? 0.48 : 0.32
        ctx.stroke(hairs[k])
      }
    }
    const lint = new Path2D()
    let lintAny = false
    for (let k = 0; k < this.nLint; k++) {
      if (this.ts[k] > tip - 4) break
      const b = k * 26
      if (!inside(this.tq[b], this.tq[b + 1])) continue
      lintAny = true
      for (let j = 0; j < 4; j++) {
        const e = b + 2 + j * 6
        lint.moveTo(this.tq[e], this.tq[e + 1])
        lint.quadraticCurveTo(this.tq[e + 2], this.tq[e + 3], this.tq[e + 4], this.tq[e + 5])
      }
    }
    if (lintAny) {
      ctx.strokeStyle = LINT
      ctx.lineWidth = 0.35
      ctx.stroke(lint)
    }

    // ---- frayed ends
    if (open) this.drawFray(ctx, tip, fray, 1, unravel, inside, tipFray)
    if (o.freeStart) this.drawFray(ctx, 0, startFray, -1, 0, inside, 1)
  }

  /**
   * The free end of the thread: its plies untwist and part, and their fibres splay. `dir` 1
   * is the tip (fraying forward), -1 the very start (fraying backward).
   */
  private drawFray(
    ctx: CanvasRenderingContext2D,
    at: number,
    len: number,
    dir: 1 | -1,
    unravel: number,
    inside: (x: number, y: number) => boolean,
    amount: number,
  ) {
    const c = this.c
    const d = this.d
    const lam = this.pitch
    const rp = 0.27 * d
    const from = dir > 0 ? at - len : at + len
    const i = Math.min(c.n - 1, Math.max(0, Math.round(at / c.step)))
    if (!inside(c.x[i], c.y[i])) return
    const tx = c.ny[i] * dir
    const ty = -c.nx[i] * dir
    const nx = c.nx[i]
    const ny = c.ny[i]
    for (let p = 0; p < 3; p++) {
      const strand = new Path2D()
      let ex = 0
      let ey = 0
      for (let j = 0; j <= 8; j++) {
        const f = j / 8
        const s = from + (at - from) * f
        const k = Math.min(c.n - 1, Math.max(0, Math.round(s / c.step)))
        const phi = ((s - (p / 3) * lam) / lam) * 6.283 + this.jitter(s)
        const spread = smooth(0.15, 1, f)
        const off = rp * Math.sin(phi) * (1 - 0.7 * spread) + (p - 1) * spread * (0.32 + 0.9 * unravel) * d * amount
        const x = c.x[k] + c.nx[k] * off
        const y = c.y[k] + c.ny[k] * off
        if (j) strand.lineTo(x, y)
        else strand.moveTo(x, y)
        ex = x
        ey = y
      }
      ctx.strokeStyle = PLY[p]
      ctx.lineWidth = d * 0.36
      ctx.stroke(strand)
      // the ply's own fibres, splaying out of its end
      const fib = new Path2D()
      const nf = 3 + Math.round(unravel * 3)
      for (let f = 0; f < nf; f++) {
        const r = this.frayR[(p * 9 + f) % 36]
        const r2 = this.frayR[(p * 9 + f + 17) % 36]
        const L = d * (0.7 + 1.3 * r) * (1 + 1.6 * unravel) * amount
        const ang = (r2 - 0.5) * (0.9 + 0.8 * unravel) + (p - 1) * 0.35
        const ca = Math.cos(ang)
        const sa = Math.sin(ang)
        const dx = tx * ca + nx * sa
        const dy = ty * ca + ny * sa
        fib.moveTo(ex, ey)
        fib.quadraticCurveTo(ex + dx * L * 0.5 - dy * L * (r - 0.5) * 0.5, ey + dy * L * 0.5 + dx * L * (r - 0.5) * 0.5, ex + dx * L, ey + dy * L)
      }
      ctx.strokeStyle = p === 1 ? FIBRE_LIGHT : HAIRS[0]
      ctx.lineWidth = 0.4
      ctx.stroke(fib)
    }
  }
}
