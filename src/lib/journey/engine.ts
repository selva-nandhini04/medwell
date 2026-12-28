/**
 * The "Journey of Life" particle engine.
 *
 * One continuous particle system drives the whole narrative:
 *  - background particles behave like analogue TV static,
 *  - a subset converges into a fetus (sampled from shaded artwork), then travels with scroll,
 *  - the mother appears as a soft violet figure (a DOM layer the engine sizes and fades;
 *    her particle count is zero),
 *  - the fetus settles inside her belly while nearby static drifts into an orbit around it.
 *
 * Simulation runs on typed arrays inside requestAnimationFrame. React never re-renders per frame.
 * Rendering uses WebGL points (additive blending) and falls back to Canvas 2D.
 */
import { SOURCES, WOMB, type SourceImage } from './sources'
import { mulberry32, sampleImage } from './sampler'

export type Tier = 'high' | 'mid' | 'low'

export interface EngineHandles {
  canvas: HTMLCanvasElement
  mother: HTMLElement
  /** her bump alone, layered above the particles so the fetus reads as inside her */
  motherFront?: HTMLElement
  halo: HTMLElement
  womb: HTMLElement
}

export interface EngineOptions {
  getProgress: () => number
  reducedMotion: boolean
  tier: Tier
  /** place the fetus on the left of the opening screen (text on the right) */
  mirror?: boolean
  /** how long the fetus takes to gather, in ms (default 5200) */
  introMs?: number
  sources: { fetus: SourceImage; mother: SourceImage }
}

const COUNTS: Record<Tier, { bg: number; fetus: number; mother: number }> = {
  // the mother is drawn as a figure (a DOM layer), so she takes no particles
  high: { bg: 6000, fetus: 11000, mother: 0 },
  mid: { bg: 3600, fetus: 7000, mother: 0 },
  low: { bg: 1800, fetus: 4000, mother: 0 },
}

const ROLE_BG = 0
/** the static is quieter on the light page, so it reads as texture rather than dirt */
const BG_INK = 0.42
const ROLE_FETUS = 1
const ROLE_MOTHER = 2

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (v: number) => v * v * (3 - 2 * v)
const seg = (s: number, a: number, b: number) => smooth(clamp01((s - a) / (b - a)))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** cheap integer hash → 0..1 */
const hash = (n: number) => {
  let x = Math.imul(n | 0, 0x27d4eb2d)
  x ^= x >>> 15
  x = Math.imul(x, 0x165667b1)
  x ^= x >>> 13
  return ((x >>> 0) % 10007) / 10007
}

const FETUS_BOX = Math.max(SOURCES.fetus.width, SOURCES.fetus.height)

interface Layout {
  fx: number
  fy: number
  fSize: number
  fRot: number
  fetusForm: number
  fetusAlpha: number
  mLeft: number
  mTop: number
  mK: number
  motherAlpha: number
  motherForm: number
  wx: number
  wy: number
  wr: number
  converge: number
  wombGlow: number
  bgShift: number
  staticAmt: number
  bgAlpha: number
  global: number
}

/** Maps scroll progress (0..1 across the journey) to the stage. Pure function of viewport + progress. */
export function computeLayout(vw: number, vh: number, s: number, mirror = false): Layout {
  const mobile = !(vw >= 768 && vh <= vw * 1.15) // phones and portrait tablets (matches the CSS "wide" variant)
  // phones held sideways: little height, so the mother stands to the right of the copy
  const short = !mobile && vh < 560
  // The figures are composed on a stage no larger than 1920×1080, centred in the viewport, so
  // very large screens (and browsers zoomed far out) keep the 1080p composition instead of
  // stretching the mother and thinning her dots out.
  const w = Math.min(vw, 1920)
  const h = Math.min(vh, 1080)
  const ox = (vw - w) / 2
  const oy = (vh - h) / 2
  const travel = seg(s, 0.08, 0.24)
  const toWomb = seg(s, 0.33, 0.58)
  const motherIn = seg(s, 0.27, 0.46)
  const motherForm = seg(s, 0.28, 0.52)
  const converge = seg(s, 0.55, 0.7)
  const wombGlow = seg(s, 0.54, 0.72)
  const fadeOut = seg(s, 0.86, 0.995)

  // mother, centred
  // keep the mother below the fixed nav (~76px) and inside the viewport at any zoom
  const mTop = mobile ? h * 0.26 : Math.max(h * 0.09, 80)
  const mh = mobile ? Math.min(h * 0.7, w * 1.6) : Math.min(h * 0.86, h - mTop - h * 0.02)
  const mK = mh / SOURCES.mother.height
  const mw = SOURCES.mother.width * mK
  const mLeft = (short ? w * 0.72 : w * 0.5) - mw * 0.5
  // (mTop is computed above, before mh)
  const wx = mLeft + WOMB.x * mK
  const wy = mTop + WOMB.y * mK
  const wr = WOMB.r * mK

  // fetus path: hero → horizontal journey → curved descent between the mother's hands
  // Hero: keep the fetus clear of the headline at any viewport (and so at any browser zoom).
  // The headline uses .t-hero = clamp(2rem, min(3.7vw, 6.2vh), 3.5rem) (Archivo Narrow, sentence
  // case); its longest line measures about 8.6em wide and it sits in a 1400px container with 3rem padding.
  let S0: number
  let P0: number[]
  if (mobile) {
    S0 = Math.min(w * 0.6, h * 0.3)
    P0 = [w * 0.7, h * 0.86]
  } else {
    const fontPx = Math.min(56, Math.max(32, Math.min(w * 0.037, h * 0.062)))
    const textRight = Math.max(0, (w - 1400) / 2) + 48 + fontPx * 9.2
    const FW = 0.42 // fetus half-width as a fraction of its size
    S0 = Math.min(h * 0.66, w * 0.4, (w - textRight - 48) / (FW * 2))
    S0 = Math.max(S0, Math.min(h * 0.4, w * 0.22))
    const x = Math.max(w * 0.6, textRight + 24 + S0 * FW)
    P0 = [Math.min(x, w - S0 * FW - 16), h * (short ? 0.55 : 0.54)]
  }
  // mirrored: the baby sits in the left half, centred in the space beside the words
  if (mirror) {
    if (mobile) P0[0] = w - P0[0]
    else {
      // a little smaller, centred in the space left of the words (which sit at the container's
      // right, at most min(46vw, 40rem) wide; see Journey's hero copy)
      S0 *= 0.86
      const left = Math.max(0, (w - 1400) / 2) + 48
      const textLeft = w - left - Math.min(w * 0.46, 640)
      P0[0] = Math.max(S0 * 0.42 + 24, (left + textLeft) / 2)
      P0[1] += h * 0.045
    }
  }
  const P1 = mobile ? [w * 0.38, h * 0.68] : [w * 0.26, h * 0.52]
  const C = mobile ? [w * 0.24, h * 0.42] : [w * 0.34, h * 0.24]
  const S1 = S0 * 0.82
  const S2 = wr * 2 * 1.18

  let fx: number, fy: number, fSize: number, fRot: number
  if (toWomb <= 0) {
    fx = mix(P0[0], P1[0], travel)
    fy = mix(P0[1], P1[1], travel) + Math.sin(travel * Math.PI) * -h * 0.03
    fSize = mix(S0, S1, travel)
    fRot = mix(0, -0.22, travel)
  } else {
    const u = toWomb
    const iu = 1 - u
    fx = iu * iu * P1[0] + 2 * iu * u * C[0] + u * u * wx
    fy = iu * iu * P1[1] + 2 * iu * u * C[1] + u * u * wy
    fSize = mix(S1, S2, smooth(u))
    // a slow somersault, ending head-down as a baby lies late in pregnancy
    fRot = mix(-0.22, 2.5, u)
  }

  return {
    fx: fx + ox,
    fy: fy + oy,
    fSize,
    fRot,
    fetusForm: 1 - fadeOut * 0.75,
    fetusAlpha: 1 - fadeOut * 0.85,
    mLeft: mLeft + ox,
    mTop: mTop + oy,
    mK,
    motherAlpha: motherIn * (1 - fadeOut),
    motherForm: motherForm * (1 - fadeOut * 0.85),
    wx: wx + ox,
    wy: wy + oy,
    wr,
    converge: converge * (1 - fadeOut * 0.6),
    wombGlow: wombGlow * (1 - fadeOut),
    bgShift: travel * vw * 0.28 + toWomb * vw * 0.1,
    staticAmt: 1 - 0.72 * toWomb,
    bgAlpha: 1 - 0.5 * motherIn,
    global: 1 - fadeOut * 0.55,
  }
}

/* ------------------------------------------------------------------ renderers */

interface Renderer {
  resize(w: number, h: number, dpr: number): void
  draw(buf: Float32Array, n: number): void
  dispose(): void
}

const VERT = `
attribute vec2 a_pos;
attribute float a_size;
attribute float a_alpha;
attribute float a_tone;
uniform vec2 u_res;
uniform float u_dpr;
varying float v_alpha;
varying float v_tone;
void main(){
  vec2 c = a_pos / u_res * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
  gl_PointSize = max(1.0, a_size * u_dpr);
  v_alpha = a_alpha;
  v_tone = a_tone;
}`

const FRAG = `
precision mediump float;
varying float v_alpha;
varying float v_tone;
void main(){
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d);
  float a = v_alpha * (1.0 - smoothstep(0.2, 0.5, r));
  // ink on a light page: soft lilac for the faint static → brand indigo #4120a9 for the form
  vec3 lilac = vec3(0.70, 0.63, 0.92);
  vec3 violet = vec3(0.416, 0.247, 0.847);
  vec3 indigo = vec3(0.255, 0.125, 0.663);
  vec3 col = mix(lilac, violet, smoothstep(0.0, 0.6, v_tone));
  col = mix(col, indigo, smoothstep(0.55, 1.05, v_tone));
  col = mix(col, vec3(0.17, 0.08, 0.45), clamp(v_tone - 1.05, 0.0, 1.0));
  gl_FragColor = vec4(col * a, a);
}`

function createWebGL(canvas: HTMLCanvasElement): Renderer | null {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    powerPreference: 'high-performance',
  })
  if (!gl) return null
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader')
    return s
  }
  let prog: WebGLProgram
  try {
    prog = gl.createProgram()!
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  } catch {
    return null
  }
  gl.useProgram(prog)
  const vbo = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
  const stride = 5 * 4
  const attr = (name: string, size: number, offset: number) => {
    const loc = gl.getAttribLocation(prog, name)
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset)
  }
  attr('a_pos', 2, 0)
  attr('a_size', 1, 8)
  attr('a_alpha', 1, 12)
  attr('a_tone', 1, 16)
  const uRes = gl.getUniformLocation(prog, 'u_res')
  const uDpr = gl.getUniformLocation(prog, 'u_dpr')
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA) // ink: normal (premultiplied) blending on the light page
  gl.clearColor(0, 0, 0, 0)
  let capacity = 0

  return {
    resize(w, h, dpr) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(uRes, w, h)
      gl.uniform1f(uDpr, dpr)
    },
    draw(buf, n) {
      gl.clear(gl.COLOR_BUFFER_BIT)
      if (buf.byteLength > capacity) {
        gl.bufferData(gl.ARRAY_BUFFER, buf, gl.DYNAMIC_DRAW)
        capacity = buf.byteLength
      } else {
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf.subarray(0, n * 5))
      }
      gl.drawArrays(gl.POINTS, 0, n)
    },
    dispose() {
      gl.deleteBuffer(vbo)
      gl.deleteProgram(prog)
    },
  }
}

function create2D(canvas: HTMLCanvasElement): Renderer {
  const ctx = canvas.getContext('2d')!
  let W = 0
  let H = 0
  let D = 1
  return {
    resize(w, h, dpr) {
      W = w
      H = h
      D = dpr
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    },
    draw(buf, n) {
      ctx.setTransform(D, 0, 0, D, 0, 0)
      ctx.clearRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'source-over'
      for (let i = 0; i < n; i++) {
        const o = i * 5
        const a = buf[o + 3]
        if (a < 0.02) continue
        const t = Math.min(1, buf[o + 4])
        ctx.globalAlpha = Math.min(1, a)
        ctx.fillStyle = `rgb(${(178 - 113 * t) | 0},${(160 - 128 * t) | 0},${(235 - 66 * t) | 0})`
        const s = Math.max(0.8, buf[o + 2] * 0.8)
        ctx.fillRect(buf[o] - s / 2, buf[o + 1] - s / 2, s, s)
      }
      ctx.globalAlpha = 1
    },
    dispose() {},
  }
}

/* ------------------------------------------------------------------ engine */

export class JourneyEngine {
  private h: EngineHandles
  private o: EngineOptions
  private r: Renderer
  readonly usingWebGL: boolean
  private n = 0
  private role!: Uint8Array
  private seed!: Float32Array
  private depth!: Float32Array
  private baseX!: Float32Array
  private baseY!: Float32Array
  private tx!: Float32Array
  private ty!: Float32Array
  private edge!: Float32Array
  private lum!: Float32Array
  private delay!: Float32Array
  private drifter!: Uint8Array
  private orbit!: Float32Array
  private px!: Float32Array
  private py!: Float32Array
  private out!: Float32Array
  private W = 0
  private H = 0
  private dpr = 1
  private raf = 0
  private running = false
  private t0 = 0
  private introStart = -1
  private mouseX = -9999
  private mouseY = -9999
  private smX = -9999
  private smY = -9999
  private lastProgress = -1
  private lastFrame = -1
  private dirty = true
  private onResize = () => this.resize()
  private onMove = (e: PointerEvent) => {
    this.mouseX = e.clientX
    this.mouseY = e.clientY
  }
  private onLeave = () => {
    this.mouseX = this.mouseY = -9999
  }

  constructor(handles: EngineHandles, opts: EngineOptions) {
    this.h = handles
    this.o = opts
    const gl = opts.tier === 'low' ? null : createWebGL(handles.canvas)
    this.usingWebGL = !!gl
    this.r = gl ?? create2D(handles.canvas)
    this.build(gl ? opts.tier : 'low')
    this.resize()
    window.addEventListener('resize', this.onResize)
    if (!opts.reducedMotion) {
      window.addEventListener('pointermove', this.onMove, { passive: true })
      document.addEventListener('pointerleave', this.onLeave)
    }
    this.t0 = performance.now()
  }

  private build(tier: Tier) {
    const c = COUNTS[tier]
    const fetus = sampleImage(this.o.sources.fetus, { count: c.fetus, gamma: 1.1, edge: 0.2, seed: 7 })
    const mother = sampleImage(this.o.sources.mother, { count: c.mother, gamma: 1.1, edge: 0.2, seed: 11 })
    const n = c.bg + fetus.count + mother.count
    this.n = n
    this.role = new Uint8Array(n)
    this.seed = new Float32Array(n)
    this.depth = new Float32Array(n)
    this.baseX = new Float32Array(n)
    this.baseY = new Float32Array(n)
    this.tx = new Float32Array(n)
    this.ty = new Float32Array(n)
    this.edge = new Float32Array(n)
    this.lum = new Float32Array(n)
    this.delay = new Float32Array(n)
    this.drifter = new Uint8Array(n)
    this.orbit = new Float32Array(n)
    this.px = new Float32Array(n)
    this.py = new Float32Array(n)
    this.out = new Float32Array(n * 5)
    const rnd = mulberry32(2021)
    let i = 0
    for (let k = 0; k < c.bg; k++, i++) {
      this.role[i] = ROLE_BG
      // ~18% of the static is later drawn into an orbit around the womb
      this.orbit[i] = rnd() < 0.18 ? 0.15 + rnd() * 0.85 : 0
    }
    for (let k = 0; k < fetus.count; k++, i++) {
      this.role[i] = ROLE_FETUS
      // normalised around the fetus's brightness-weighted centre
      // mirrored, the baby faces right, towards the words beside it
      this.tx[i] = ((fetus.pts[k * 2] - fetus.cx) / FETUS_BOX) * (this.o.mirror ? -1 : 1)
      this.ty[i] = (fetus.pts[k * 2 + 1] - fetus.cy) / FETUS_BOX
      this.edge[i] = fetus.edge[k]
      this.lum[i] = fetus.lum[k]
      this.drifter[i] = rnd() < 0.08 ? 1 : 0
    }
    for (let k = 0; k < mother.count; k++, i++) {
      this.role[i] = ROLE_MOTHER
      this.tx[i] = mother.pts[k * 2]
      this.ty[i] = mother.pts[k * 2 + 1]
      this.edge[i] = mother.edge[k]
      this.lum[i] = mother.lum[k]
    }
    for (let k = 0; k < n; k++) {
      this.seed[k] = rnd()
      this.depth[k] = 0.25 + Math.pow(rnd(), 1.6) * 0.75
      this.baseX[k] = rnd()
      this.baseY[k] = rnd()
      // formation sweeps outward from the core, with randomness
      const r = this.role[k] === ROLE_FETUS ? Math.hypot(this.tx[k], this.ty[k]) * 1.6 : 0
      this.delay[k] = Math.min(1, r * 0.9 + rnd() * 0.45)
      this.px[k] = NaN
    }
  }

  private resize() {
    const w = this.h.canvas.clientWidth || window.innerWidth
    const h = this.h.canvas.clientHeight || window.innerHeight
    const cap = this.o.tier === 'high' ? 2 : 1.5
    this.dpr = Math.min(window.devicePixelRatio || 1, cap)
    this.W = w
    this.H = h
    this.r.resize(w, h, this.dpr)
    this.dirty = true
    if (!this.running) this.frame(performance.now())
  }

  /** 0 before the fetus starts gathering, 1 once it has fully formed. */
  introProgress() {
    if (this.o.reducedMotion) return 1
    return this.introStart < 0 ? 0 : clamp01((performance.now() - this.introStart) / (this.o.introMs ?? 5200))
  }

  /** Begin the formation sequence (called once the preloader has gone). */
  beginIntro() {
    if (this.introStart < 0) this.introStart = performance.now()
    this.dirty = true
  }

  setActive(active: boolean) {
    if (active && !this.running) {
      this.running = true
      this.raf = requestAnimationFrame(this.loop)
    } else if (!active && this.running) {
      this.running = false
      cancelAnimationFrame(this.raf)
    }
  }

  private loop = (now: number) => {
    if (!this.running) return
    this.raf = requestAnimationFrame(this.loop)
    if (this.o.reducedMotion) {
      // render only when scroll or size has changed
      const p = this.o.getProgress()
      if (!this.dirty && Math.abs(p - this.lastProgress) < 1e-4) return
    }
    this.frame(now)
  }

  private frame(now: number) {
    const { W, H, o } = this
    const reduced = o.reducedMotion
    const s = o.getProgress()
    this.lastProgress = s
    this.dirty = false
    const t = reduced ? 12 : (now - this.t0) / 1000
    const intro = reduced ? 1 : this.introStart < 0 ? 0 : clamp01((now - this.introStart) / (o.introMs ?? 5200))
    const L = computeLayout(W, H, s, o.mirror)

    // smoothed pointer
    if (this.mouseX < -9000) {
      this.smX = this.smY = -9999
    } else if (this.smX < -9000) {
      this.smX = this.mouseX
      this.smY = this.mouseY
    } else {
      this.smX += (this.mouseX - this.smX) * 0.12
      this.smY += (this.mouseY - this.smY) * 0.12
    }
    const mx = this.smX
    const my = this.smY
    const mR = Math.min(170, W * 0.18)
    // The fetus and mother never react to the pointer: dots flying apart under a cursor read as
    // harm to the baby. They hold their form; only the background static parts around it.
    const scatter = (gx: number, gy: number, _sd: number): [number, number, number] => [gx, gy, 0]

    const breath = 1 + (reduced ? 0 : Math.sin(t * 1.15) * 0.014)
    const cosR = Math.cos(L.fRot)
    const sinR = Math.sin(L.fRot)
    const fScale = L.fSize * breath
    const pSize = Math.max(0.7, Math.min(1.2, L.fSize / 360))
    const mSize = Math.max(0.7, Math.min(1.15, L.mK * 1.15))
    const bandY = (((t * 0.085) % 1.5) - 0.25) * H
    const bandW = H * 0.07
    const tick = Math.floor(t * 18)
    const out = this.out
    // easing is scaled to the real frame time, so slow GPUs (or huge, zoomed-out canvases)
    // form the figures as quickly as a 60fps machine does
    const dt = this.lastFrame < 0 ? 1 : Math.min(30, Math.max(0.25, (now - this.lastFrame) / (1000 / 60)))
    this.lastFrame = now
    const ease = reduced ? 1 : 1 - Math.pow(1 - 0.11, dt)
    const motherEase = reduced ? 1 : 1 - Math.pow(1 - 0.07, dt)

    for (let i = 0; i < this.n; i++) {
      const role = this.role[i]
      const sd = this.seed[i]
      const d = this.depth[i]

      /* --- the static field (every particle's "scattered" state) --- */
      let x = this.baseX[i] * W + L.bgShift * d + (reduced ? 0 : t * (2 + d * 7))
      x = ((x % W) + W) % W
      let y = this.baseY[i] * H + (reduced ? 0 : Math.sin(t * 0.25 + sd * 6.28) * 7 * d)
      const by = (y - bandY) / bandW
      const band = Math.exp(-by * by)
      if (!reduced) {
        x +=
          (Math.sin(y * 0.045 + t * 2.1) * (2.5 + 22 * band) +
            Math.sin(y * 0.007 - t * 0.55 + d * 3) * 10 +
            (hash(((y / 3) | 0) + tick * 131) - 0.5) * 26 * band) *
          L.staticAmt
      }
      const flick = reduced ? 0.8 : 0.5 + 0.5 * Math.sin(t * (1.3 + sd * 5) + sd * 40)
      let alpha = (0.16 + 0.5 * d) * flick * (0.85 + 0.6 * band * L.staticAmt)
      if (!reduced && hash(i * 7 + tick) > 0.9965) alpha = 0.9
      let size = 0.7 + d * 1.5
      let tone = 0.12 + 0.45 * d + band * 0.3

      /* --- pointer: a gentle parting of the background static only --- */
      if (role === ROLE_BG && mx > -9000) {
        const dx = x - mx
        const dy = y - my
        const dist = Math.hypot(dx, dy)
        if (dist < mR && dist > 0.01) {
          const f = (1 - dist / mR) ** 2 * 34 * d
          x += (dx / dist) * f
          y += (dy / dist) * f
          tone += (1 - dist / mR) * 0.35
        }
      }

      if (role === ROLE_BG) {
        const ow = this.orbit[i]
        if (ow > 0 && L.converge > 0) {
          const a = sd * 6.283 + t * (0.12 + ow * 0.2) * (sd > 0.5 ? 1 : -1)
          const rr = L.wr * (1.15 + ow * 1.4 + Math.sin(t * 0.8 + sd * 9) * 0.04)
          const k = L.converge * (0.55 + 0.45 * ow)
          x = mix(x, L.wx + Math.cos(a) * rr, k)
          y = mix(y, L.wy + Math.sin(a) * rr * 0.92, k)
          alpha = mix(alpha, 0.3 + 0.35 * (1 - ow), k)
          tone = mix(tone, 0.8, k)
          size = mix(size, 1.1, k)
        }
        this.px[i] = x
        this.py[i] = y
        alpha *= L.bgAlpha * BG_INK
      } else if (role === ROLE_FETUS) {
        let f = smooth(clamp01((intro * 1.45 - this.delay[i] * 0.95) / 0.5)) * L.fetusForm
        let lx = this.tx[i] * fScale
        let ly = this.ty[i] * fScale
        if (this.drifter[i]) {
          f *= 0.5 + 0.28 * Math.sin(t * 0.35 + sd * 20)
          lx += Math.sin(t * 0.5 + sd * 17) * fScale * 0.06
          ly += Math.cos(t * 0.4 + sd * 13) * fScale * 0.06
        } else if (!reduced) {
          lx += Math.sin(t * 1.4 + sd * 31) * 0.7
          ly += Math.cos(t * 1.2 + sd * 23) * 0.7
        }
        const [gx, gy, hit] = scatter(L.fx + lx * cosR - ly * sinR, L.fy + lx * sinR + ly * cosR, sd)
        const tx = mix(x, gx, f)
        const ty = mix(y, gy, f)
        if (Number.isNaN(this.px[i])) {
          this.px[i] = tx
          this.py[i] = ty
        } else {
          this.px[i] += (tx - this.px[i]) * ease
          this.py[i] += (ty - this.py[i]) * ease
        }
        const l = this.lum[i]
        const e = this.edge[i]
        alpha = mix(alpha, Math.min(1, 0.34 + 0.75 * Math.pow(l, 0.8) + 0.2 * e) * (this.drifter[i] ? 0.6 : 1), f) * L.fetusAlpha
        size = mix(size, (0.85 + l * 1.0) * pSize, f)
        tone = mix(tone, 0.42 + 0.85 * l + 0.25 * e + L.converge * 0.25, f)
        tone += hit * 0.4
      } else {
        // the mother: gathers out of the static as she appears
        const f = smooth(clamp01((L.motherForm * 1.4 - sd * 0.4) / 1))
        const [gx, gy] = scatter(
          L.mLeft + this.tx[i] * L.mK + (reduced ? 0 : Math.sin(t * 0.9 + sd * 40) * 0.7),
          L.mTop + this.ty[i] * L.mK + (reduced ? 0 : Math.cos(t * 0.7 + sd * 30) * 0.7),
          sd,
        )
        const tx = mix(x, gx, f)
        const ty = mix(y, gy, f)
        if (Number.isNaN(this.px[i])) {
          this.px[i] = tx
          this.py[i] = ty
        } else {
          this.px[i] += (tx - this.px[i]) * motherEase
          this.py[i] += (ty - this.py[i]) * motherEase
        }
        const l = this.lum[i]
        const e = this.edge[i]
        alpha = mix(alpha * L.bgAlpha, Math.min(1, 0.26 + 0.8 * Math.pow(l, 0.85) + 0.3 * e), f)
        size = mix(size, (0.85 + l * 0.9) * mSize, f)
        tone = mix(tone, 0.5 + 0.75 * l + 0.3 * e, f)
      }

      const ob = i * 5
      out[ob] = this.px[i]
      out[ob + 1] = this.py[i]
      out[ob + 2] = size
      out[ob + 3] = alpha * L.global
      out[ob + 4] = tone
    }

    this.r.draw(out, this.n)
    this.applyDom(L, intro, t)
  }

  /** Mother aura + glows are DOM layers; update them directly (no React). */
  private applyDom(L: Layout, intro: number, t: number) {
    const { mother, halo, womb } = this.h
    const mw = SOURCES.mother.width * L.mK
    const mh = SOURCES.mother.height * L.mK
    mother.style.width = `${mw}px`
    mother.style.height = `${mh}px`
    mother.style.transform = `translate3d(${L.mLeft}px, ${L.mTop + (1 - L.motherAlpha) * 24}px, 0)`
    mother.style.opacity = `${L.motherAlpha}`
    mother.style.filter = L.motherAlpha > 0.99 ? '' : `blur(${((1 - L.motherAlpha) * 14).toFixed(1)}px)`
    const front = this.h.motherFront
    if (front) {
      front.style.width = mother.style.width
      front.style.height = mother.style.height
      front.style.transform = mother.style.transform
      front.style.opacity = mother.style.opacity
      front.style.filter = mother.style.filter
    }

    const hs = L.fSize * 1.5
    halo.style.width = halo.style.height = `${hs}px`
    halo.style.transform = `translate3d(${L.fx - hs / 2}px, ${L.fy - hs / 2}px, 0)`
    halo.style.opacity = `${0.55 * intro * L.fetusAlpha * (1 - L.converge * 0.6)}`

    const pulse = this.o.reducedMotion ? 1 : 1 + Math.sin(t * 1.1) * 0.04
    const ws = L.wr * 5 * pulse
    womb.style.width = womb.style.height = `${ws}px`
    womb.style.transform = `translate3d(${L.wx - ws / 2}px, ${L.wy - ws / 2}px, 0)`
    womb.style.opacity = `${L.wombGlow}`
  }

  dispose() {
    this.setActive(false)
    window.removeEventListener('resize', this.onResize)
    window.removeEventListener('pointermove', this.onMove)
    document.removeEventListener('pointerleave', this.onLeave)
    this.r.dispose()
  }
}
