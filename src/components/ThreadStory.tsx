import { useEffect, useRef } from 'react'
import { arcPts, buildCurve, clamp01, frameAt, lengthAtY, lengthNear, runPts, smooth, type Curve, type Pt } from '../lib/thread/curve'
import { FibreThread } from '../lib/thread/fibre'
import { coilStrokes, Formation, paintStrokes, stitchStrokes, type Box, type FormOptions, type Source, type Strokes } from '../lib/thread/weave'
import { usePrefersReducedMotion } from '../lib/hooks'
import { RING_GEOM } from './PregnancyWeeks'

/*
 * The Living Thread: one physical thread, from the first screen of the home page to the last.
 *
 *   hero ─ in the open space beside the headline the thread draws the Medwell mark, one line:
 *          the embrace, the head, the arm round the little one. It crosses to the arch and its
 *          fibres leave its tip and paint the photograph, stroke by stroke; then it traces the arch
 *   pregnancy (pinned) ─ its fibres wind the trimester ring, and it runs along the band as the
 *          weeks turn
 *   explore ─ it underlines "one step away"         reviews ─ it rings the rating
 *   booking ─ it runs down beside the photograph    footer ─ its fibres embroider the logo
 *
 * The thread is drawn to the "head", a line 62% down the screen, so it is laid just ahead of
 * where you read and taken back up as you scroll up. Nothing is pinned or hijacked. It is drawn
 * on canvases that are part of the page (so it scrolls with the page, never a frame behind) and
 * on one inside the pinned view.
 */

type Side = 'L' | 'R'

const HEAD = 0.62
const BAND = 800 // height of one page tile
const PEN = 620 // px/s: how fast the thread draws the mark
const MAX_SPEED = 2600 // px/s: the fastest the thread is ever laid down or taken up
const DIRTY = 44 // how far the thread's fray and hairs reach beyond its centreline
const FORM_S = 2.3 // seconds the fibres take to paint the photograph

/** A layout box in page coordinates, ignoring transforms (reveal animations move things only visually). */
function docBox(el: HTMLElement): Box {
  let x = 0
  let y = 0
  let e: HTMLElement | null = el
  while (e) {
    x += e.offsetLeft
    y += e.offsetTop
    e = e.offsetParent as HTMLElement | null
  }
  return { left: x, top: y, width: el.offsetWidth, height: el.offsetHeight }
}

/** Points on a smooth curve from p, leaving along h0, to q, arriving along h1 (unit headings). */
function hermite(p: Pt, h0: Pt, q: Pt, h1: Pt, n = 10): Pt[] {
  const k = Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.42
  const c1: Pt = [p[0] + h0[0] * k, p[1] + h0[1] * k]
  const c2: Pt = [q[0] - h1[0] * k, q[1] - h1[1] * k]
  const out: Pt[] = []
  for (let i = 1; i <= n; i++) {
    const t = i / n
    const u = 1 - t
    out.push([
      u * u * u * p[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * q[0],
      u * u * u * p[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * q[1],
    ])
  }
  return out
}

/** A pen's motion: it gathers speed, draws at an even pace, and slows to a stop. */
function penEase(t: number, a = 0.16) {
  if (t <= 0) return 0
  if (t >= 1) return 1
  const v = 1 / (1 - a)
  if (t < a) return (v * t * t) / (2 * a)
  if (t > 1 - a) return 1 - (v * (1 - t) ** 2) / (2 * a)
  return v * (t - a / 2)
}

/*
 * The Medwell mark, traced from the logo's own centreline. Unit: the mark's height; origin: the
 * centre of the head (x) and the top of the mark (y). The embrace is a single stroke, from the end
 * of its tail round the left side to the heart's dip, and from the dip over the right side and
 * in, as the arm.
 */
const EMBRACE_LEFT = [
  0.135, 0.969, 0.101, 0.966, 0.038, 0.958, -0.02, 0.945, -0.077, 0.929, -0.13, 0.906, -0.177, 0.882, -0.224, 0.853, -0.269,
  0.824, -0.316, 0.782, -0.35, 0.745, -0.382, 0.709, -0.408, 0.659, -0.421, 0.601, -0.424, 0.538, -0.411, 0.478, -0.387, 0.428,
  -0.345, 0.383, -0.298, 0.352, -0.243, 0.339, -0.18, 0.339, -0.125, 0.36, -0.077, 0.396, -0.025, 0.428, 0.007, 0.43,
]
const EMBRACE_RIGHT = [
  0.007, 0.43, 0.064, 0.409, 0.109, 0.37, 0.161, 0.346, 0.222, 0.336, 0.282, 0.346, 0.332, 0.373, 0.379, 0.417, 0.406, 0.465,
  0.421, 0.522, 0.424, 0.585, 0.411, 0.646, 0.387, 0.701, 0.35, 0.745, 0.308, 0.78, 0.256, 0.806, 0.198, 0.822, 0.135, 0.827,
  0.072, 0.822, 0.017, 0.808, -0.038, 0.787, -0.088, 0.764, -0.133, 0.738, -0.182, 0.703, -0.222, 0.674,
]
const HEAD_C: Pt = [0, 0.148]
const HEAD_R = 0.1175
const BABY_C: Pt = [0.142, 0.651]
const BABY_R = 0.0906
/** the height at which the drawn mark leaves to the right */
const MARK_EXIT = 0.572

/**
 * The mark as one continuous line. It begins at the tail of the embrace (the thread's own free
 * end), rounds the left side to the heart's dip, loops up into the head and back down, goes over
 * the right side and curls in as the arm, reaches over and winds the little one like a small
 * ball of thread, and leaves to the right.
 */
function markLine(): Pt[] {
  const pts: Pt[] = []
  for (let i = 0; i < EMBRACE_LEFT.length; i += 2) pts.push([EMBRACE_LEFT[i], EMBRACE_LEFT[i + 1]])
  // up into the head and back down, crossing at the dip
  const j1 = Math.PI / 2 - 0.62
  const j2 = Math.PI / 2 + 0.62
  pts.push([0.03, 0.352])
  const n = 22
  for (let i = 0; i <= n; i++) {
    const th = j1 - (i / n) * (2 * Math.PI - (j2 - j1))
    pts.push([HEAD_C[0] + Math.cos(th) * HEAD_R, HEAD_C[1] + Math.sin(th) * HEAD_R])
  }
  pts.push([-0.03, 0.352])
  for (let i = 2; i < EMBRACE_RIGHT.length; i += 2) pts.push([EMBRACE_RIGHT[i], EMBRACE_RIGHT[i + 1]])
  // the arm reaches up and over the little one, and winds round it
  pts.push([-0.247, 0.645], [-0.252, 0.608], [-0.232, 0.576], [-0.19, 0.552], [-0.125, 0.541], [-0.05, 0.545], [0.03, 0.552], [0.09, 0.557])
  const m = 36
  for (let i = 0; i <= m; i++) {
    const f = i / m
    const th = -Math.PI / 2 + f * 4 * Math.PI
    const r = BABY_R * (0.98 - 0.5 * f)
    pts.push([BABY_C[0] + Math.cos(th) * r, BABY_C[1] + Math.sin(th) * r])
  }
  // and leaves, over the right side of the embrace
  pts.push([0.25, MARK_EXIT + 0.004], [0.35, MARK_EXIT], [0.46, MARK_EXIT])
  return pts
}

interface Tile {
  x0: number
  y0: number
  x1: number
  y1: number
  cv: HTMLCanvasElement | null
  ctx: CanvasRenderingContext2D | null
  dirty: [number, number, number, number] | null
}

/** An object the fibres build: its strokes, and while it is being made, its canvases. */
interface ImageForm {
  form: Formation
  box: Box
  /** the canvases' origin on the page (on a device pixel), size in device pixels, and scale */
  ox: number
  oy: number
  pw: number
  ph: number
  scale: number
  paintRaster: (ctx: CanvasRenderingContext2D) => void
  /** the object's real pixels; the patches laid so far (what the object shows through); the
   *  two together; and the strokes landed so far. Made when the formation starts, let go when
   *  it is over, so a finished or distant object holds no memory */
  cv: { raster: HTMLCanvasElement; mask: HTMLCanvasElement; comp: HTMLCanvasElement; laid: HTMLCanvasElement } | null
  /** the progress the mask and the landed strokes have been laid up to */
  k: number
}

interface Piece {
  c: Curve
  t: FibreThread
  shown: number
  drawn: number
}

interface Built {
  W: number
  H: number
  docH: number
  A: Piece
  S: Piece
  B: Piece
  /** where on A the thread first touches the arch */
  sTouch: number
  /** where on A it has gone round the arch's dome */
  sArc: number
  /** where on S the ring's two ends are */
  s1: number
  s2: number
  pregTop: number
  pregBottom: number
  pin: number
  laneW: number
  laneH: number
  stageBox: Box
  thStart: number
  thEnd: number
  headY: number
  tiles: Tile[]
  heroRegion: Box
  logoRegion: Box
}

const HIDE_RING = 'linear-gradient(90deg, #000 -20%, transparent -10%)'
const NO_FACE = 'polygon(0% 0%, 0% 0%, 0% 0%)'

/** The front face of the ring's band between two angles, as a CSS polygon (as PregnancyWeeks cuts it). */
function frontFace(a0: number, a1: number) {
  const { VB_H, CX, CY, A, B, BAND, PAD, RING_W } = RING_GEOM
  const at = (x: number, y: number) => `${(((x + PAD) / RING_W) * 100).toFixed(2)}% ${((y / VB_H) * 100).toFixed(2)}%`
  const n = Math.max(2, Math.ceil((Math.abs(a1 - a0) / Math.PI) * 40))
  const top: string[] = []
  const bottom: string[] = []
  for (let i = 0; i <= n; i++) {
    const t = a0 + ((a1 - a0) * i) / n
    const x = CX + A * Math.cos(t)
    const y = CY + B * Math.sin(t)
    top.push(at(x, y - BAND / 2))
    bottom.unshift(at(x, y + BAND / 2))
  }
  return `polygon(${[...top, ...bottom].join(',')})`
}

export function ThreadStory({ ready }: { ready: boolean }) {
  const reduced = usePrefersReducedMotion()
  const readyAt = useRef(0)
  const rebuild = useRef<(() => void) | null>(null)
  useEffect(() => {
    if (!ready || readyAt.current) return
    readyAt.current = performance.now()
    // the headline has just been set in its final lines
    rebuild.current?.()
  }, [ready])

  useEffect(() => {
    const hero = document.getElementById('home')
    const arch = document.querySelector<HTMLElement>('[data-thread="hero-arch"]')
    const archShadow = document.querySelector<HTMLElement>('[data-thread="hero-arch-shadow"]')
    const copy = document.querySelector<HTMLElement>('[data-thread="hero-copy"]')
    const preg = document.getElementById('pregnancy')
    const lane = document.querySelector<HTMLCanvasElement>('canvas[data-thread-lane="pregnancy"]')
    const stage = document.querySelector<HTMLElement>('[data-thread="stage"]')
    const ring = document.querySelector<HTMLElement>('[data-thread-obj="ring"]')
    const logo = document.querySelector<HTMLImageElement>('[data-thread-obj="logo"]')
    const explore = document.querySelector<HTMLElement>('[data-thread-anchor="explore"]')
    const badge = document.querySelector<HTMLElement>('[data-thread-anchor="reviews-badge"]')
    const booking = document.querySelector<HTMLElement>('[data-thread-anchor="appointment-photo"]')
    if (!hero || !arch || !copy || !preg || !lane || !stage || !ring || !logo) return
    const lctx = lane.getContext('2d')
    if (!lctx) return
    const archImg = arch.querySelector('img')
    const ringParts = Array.from(ring.children) as HTMLElement[]
    const ringFront = ring.querySelector<HTMLElement>('[data-ring-face="front"]')
    const frontClip = ringFront?.style.clipPath ?? ''
    let disposed = false
    let dpr = 1

    // the page-long layer the thread's tiles live in
    const layer = document.createElement('div')
    layer.setAttribute('aria-hidden', 'true')
    layer.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;pointer-events:none;z-index:30'
    document.body.append(layer)

    // ---------- the objects stay hidden until the thread has made them ----------
    const setOpacity = (el: HTMLElement | null, v: number) => {
      if (!el) return
      const op = v >= 0.999 ? '' : v.toFixed(3)
      if (el.style.opacity !== op) el.style.opacity = op
      const vis = v <= 0.001 ? 'hidden' : ''
      if (el.style.visibility !== vis) el.style.visibility = vis
    }
    // the ring is revealed by a sweep on its faces, not on the ring itself: a mask on an
    // ancestor would stop the front face's frosted glass from blurring what is behind it
    let ringMaskNow = '-'
    let ringClipNow = '-'
    /** the sweep on the ring's faces, and the front face cut to match: the frosted glass's blur
     *  ignores a mask, so that face is also clipped to the part of the band already wound */
    const ringMask = (css: string, clip: string) => {
      if (css !== ringMaskNow) {
        ringMaskNow = css
        for (const p of ringParts) {
          p.style.maskImage = css
          p.style.setProperty('-webkit-mask-image', css)
        }
      }
      if (ringFront && clip !== ringClipNow) {
        ringClipNow = clip
        ringFront.style.clipPath = clip
      }
    }
    if (!reduced) {
      setOpacity(arch, 0)
      setOpacity(archShadow, 0)
      setOpacity(logo, 0)
      ringMask(HIDE_RING, NO_FACE)
    }

    // ---------- state ----------
    let b: Built | null = null
    let heroForm: ImageForm | null = null
    let logoForm: ImageForm | null = null
    let heroStrokes: { key: string; s: Strokes } | null = null
    let logoStrokes: { key: string; s: Strokes } | null = null
    let ringForm: Formation | null = null
    let ringSrcU = 0
    let heroDone = reduced
    let introT = 0
    let formT = 0
    let wrapT = 0
    let wrapTo = -1
    let capT = 0
    let heroK = reduced ? 1 : 0
    let ringK = reduced ? 1 : 0
    let logoK = reduced ? 1 : 0
    let heroUnravel = 0
    let ringUnravel = 0
    let logoUnravel = 0
    let snap = true
    let laneFull = true
    let laneDirty: [number, number, number, number] | null = null

    // ---------- the objects the fibres build ----------
    /** the arch's outline, in its own box: a dome over a rectangle with rounded feet */
    const archPath = (w: number, h: number, br: number) => {
      const p = new Path2D()
      const ry = Math.min(h, 0.4 * h)
      p.moveTo(0, ry)
      p.ellipse(w / 2, ry, w / 2, ry, 0, Math.PI, Math.PI * 2)
      p.lineTo(w, h - br)
      p.arcTo(w, h, w - br, h, br)
      p.lineTo(br, h)
      p.arcTo(0, h, 0, h - br, br)
      p.closePath()
      return p
    }
    /** a picture drawn as `object-fit: cover` with `object-position` px py */
    const drawCover = (ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number, px: number, py: number) => {
      const iw = img.naturalWidth
      const ih = img.naturalHeight
      const s = Math.max(w / iw, h / ih)
      ctx.drawImage(img, (w - iw * s) * px, (h - ih * s) * py, iw * s, ih * s)
    }
    const readPixels = (w: number, h: number, paintIt: (ctx: CanvasRenderingContext2D) => void) => {
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      const ctx = c.getContext('2d', { willReadFrequently: true })
      if (!ctx) return null
      ctx.imageSmoothingQuality = 'high'
      paintIt(ctx)
      try {
        return ctx.getImageData(0, 0, w, h)
      } catch {
        return null
      }
    }
    const makeForm = (box: Box, strokes: Strokes, opts: FormOptions, paintRaster: (ctx: CanvasRenderingContext2D) => void): ImageForm => {
      const ox = Math.floor(box.left * dpr) / dpr
      const oy = Math.floor(box.top * dpr) / dpr
      const pw = Math.max(1, Math.ceil((box.left + box.width) * dpr) - Math.round(ox * dpr))
      const ph = Math.max(1, Math.ceil((box.top + box.height) * dpr) - Math.round(oy * dpr))
      return { form: new Formation(strokes, opts), box, ox, oy, pw, ph, scale: dpr, paintRaster, cv: null, k: 0 }
    }
    const canvasesOf = (f: ImageForm) => {
      if (f.cv) return f.cv
      const mk = () => {
        const c = document.createElement('canvas')
        c.width = f.pw
        c.height = f.ph
        const ctx = c.getContext('2d')!
        // drawn in the object's own box
        ctx.setTransform(f.scale, 0, 0, f.scale, (f.box.left - f.ox) * f.scale, (f.box.top - f.oy) * f.scale)
        return c
      }
      const raster = mk()
      const rctx = raster.getContext('2d')!
      rctx.imageSmoothingQuality = 'high'
      f.paintRaster(rctx)
      f.cv = { raster, mask: mk(), comp: mk(), laid: mk() }
      f.k = 0
      return f.cv
    }
    const dropCanvases = (f: ImageForm | null) => {
      if (!f?.cv) return
      for (const c of [f.cv.raster, f.cv.mask, f.cv.comp, f.cv.laid]) {
        c.width = 0
        c.height = 0
      }
      f.cv = null
      f.k = 0
    }
    /** brings the object up to progress k: its newly laid patches and strokes, and the object
     *  shown through all the patches laid */
    const compose = (f: ImageForm, k: number) => {
      const cv = canvasesOf(f)
      const mctx = cv.mask.getContext('2d')!
      const lctx = cv.laid.getContext('2d')!
      if (k < f.k) {
        // running backwards (the visitor has scrolled back up): lay it again, up to here
        for (const c of [mctx, lctx]) {
          c.save()
          c.setTransform(1, 0, 0, 1, 0, 0)
          c.clearRect(0, 0, f.pw, f.ph)
          c.restore()
        }
        f.k = 0
      }
      if (k > f.k) {
        f.form.lay(mctx, lctx, f.k, k, f.box.width, f.box.height)
        f.k = k
      }
      const c = cv.comp.getContext('2d')!
      c.save()
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.globalCompositeOperation = 'copy'
      c.drawImage(cv.mask, 0, 0)
      c.globalCompositeOperation = 'source-over'
      // at the end the last small gaps close
      const fill = smooth(0.9, 0.99, k)
      if (fill > 0) {
        c.globalAlpha = fill
        c.fillStyle = '#000'
        c.fillRect(0, 0, f.pw, f.ph)
        c.globalAlpha = 1
      }
      c.globalCompositeOperation = 'source-in'
      c.drawImage(cv.raster, 0, 0)
      c.restore()
    }
    /** the object as far as it is made, under the thread */
    const drawObject = (ctx: CanvasRenderingContext2D, f: ImageForm) => {
      if (f.cv) ctx.drawImage(f.cv.comp, f.ox, f.oy, f.pw / f.scale, f.ph / f.scale)
    }
    /** the strokes landed on it, and the fibres still flying from the thread's tip, over the thread */
    const drawFibres = (ctx: CanvasRenderingContext2D, f: ImageForm, k: number, src: Source) => {
      const a = f.form.landedAlpha(k)
      if (f.cv && a > 0.01) {
        ctx.globalAlpha = a
        ctx.drawImage(f.cv.laid, f.ox, f.oy, f.pw / f.scale, f.ph / f.scale)
        ctx.globalAlpha = 1
      }
      f.form.draw(ctx, k, f.box, src, false)
    }

    const prepareHero = (a: Box, entry: [number, number]) => {
      dropCanvases(heroForm)
      heroForm = null
      if (!archImg || !archImg.complete || !archImg.naturalWidth) return
      const w = Math.round(a.width)
      const h = Math.round(a.height)
      if (w < 20 || h < 20) return
      const key = `${w}x${h}@${entry[0].toFixed(2)},${entry[1].toFixed(2)}`
      if (heroStrokes?.key !== key) {
        const data = readPixels(w, h, (ctx) => drawCover(ctx, archImg, w, h, 0.3, 0.5))
        if (!data) return
        const sp = w < 360 ? 7 : 8
        const mu = (sp * 0.5) / w
        const mv = (sp * 0.5) / h
        heroStrokes = {
          key,
          s: paintStrokes(data, {
            spacing: sp,
            // the arch, a little generously, so the strokes reach its very edge
            inside: (u, v) => v >= 0.4 || ((u - 0.5) / (0.5 + mu)) ** 2 + ((v - 0.4) / (0.4 + mv)) ** 2 <= 1,
            entry,
            seed: 11,
          }),
        }
      }
      const br = parseFloat(getComputedStyle(arch).borderBottomLeftRadius) || 28
      heroForm = makeForm(a, heroStrokes.s, { flight: 0.13, landed: 0.9, width: 1, texture: true }, (ctx) => {
        ctx.save()
        ctx.clip(archPath(a.width, a.height, br))
        drawCover(ctx, archImg, a.width, a.height, 0.3, 0.5)
        ctx.restore()
      })
    }

    const logoImg = new Image()
    logoImg.decoding = 'async'
    const prepareLogo = (lb: Box) => {
      dropCanvases(logoForm)
      logoForm = null
      if (!logoImg.complete || !logoImg.naturalWidth) return
      const w = Math.round(lb.width)
      const h = Math.round(lb.height)
      if (w < 20 || h < 10) return
      const key = `${w}x${h}`
      if (logoStrokes?.key !== key) {
        const data = readPixels(w, h, (ctx) => ctx.drawImage(logoImg, 0, 0, w, h))
        if (!data) return
        logoStrokes = {
          key,
          s: stitchStrokes(data, { spacing: Math.max(1.6, w / 420), angle: -1.05, maxLen: Math.max(8, w / 50), start: [0.1444, 0.02], seed: 23 }),
        }
      }
      logoForm = makeForm(lb, logoStrokes.s, { flight: 0.15, landed: 0.9, width: 0.8, bend: 0.4, sag: 0.04, texture: true }, (ctx) =>
        ctx.drawImage(logoImg, 0, 0, lb.width, lb.height),
      )
    }

    // ---------- the route ----------
    const build = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1)
      for (const t of b?.tiles ?? []) release(t)
      layer.style.height = '0px'
      const W = document.documentElement.clientWidth
      const H = window.innerHeight
      const docH = document.documentElement.scrollHeight
      layer.style.width = `${W}px`
      layer.style.height = `${docH}px`

      const mobile = W < 768
      const wide = window.matchMedia('(min-width: 768px) and (min-aspect-ratio: 20/23)').matches
      const pad = W >= 768 ? 48 : 24
      const g = Math.round(Math.max(0, (W - 1400) / 2) + pad * 0.42)
      const L = g
      const R = W - g
      const gx = (s: Side) => (s === 'L' ? L : R)
      const d = mobile ? 3.3 : 4.1
      const look = { d, pitch: d * 2.7, hairEvery: 8 }
      const navBottom = 76

      // ======== the hero ========
      const a = docBox(arch)
      const off = mobile ? 9 : 14
      const rr = a.width / 2 + off
      const acx = a.left + a.width / 2
      const domeY = a.top + a.width / 2
      const xL = acx - rr
      const xR = acx + rr
      const hb = docBox(hero)
      const heroBottom = hb.top + hb.height
      const pregBox = docBox(preg)
      const pregTop = pregBox.top
      const pregBottom = pregTop + pregBox.height

      // the open space beside the words, where the mark is drawn
      const extent = (sel: string) => {
        let r = -Infinity
        let t = Infinity
        for (const el of Array.from(copy.querySelectorAll<HTMLElement>(sel))) {
          const x = docBox(el)
          if (!x.width || !x.height) continue
          r = Math.max(r, x.left + x.width)
          t = Math.min(t, x.top)
        }
        return { r, t }
      }
      let words = extent('h1 em, h1 span:not(.block)')
      if (!Number.isFinite(words.r)) words = extent('h1')
      const kicker = extent(':scope > p:first-child')
      const para = extent(':scope > p:not(:first-child)')
      const ctas = extent('a')
      const textR = Math.max(words.r, kicker.r, para.r, ctas.r, hb.left + pad)
      const top0 = hb.top + navBottom + 30
      const cands: Box[] = []
      if (wide) {
        cands.push({ left: textR + 56, top: top0, width: xL - 64 - (textR + 56), height: heroBottom - 70 - top0 })
        // or beside the headline alone, above the paragraph
        const upperR = Math.max(words.r, kicker.r)
        if (Number.isFinite(para.t)) cands.push({ left: upperR + 56, top: top0, width: xL - 64 - (upperR + 56), height: para.t - 26 - top0 })
      } else cands.push({ left: textR + 40, top: top0, width: R - 40 - (textR + 40), height: a.top - 40 - top0 })
      // the first place is preferred (the mark then sits level with the arch); the other only
      // if it is clearly roomier
      let region: Box | null = null
      let mh = 0
      for (let i = 0; i < cands.length; i++) {
        const c = cands[i]
        if (c.width <= 0 || c.height <= 0) continue
        const h = Math.min(c.width / 0.94, c.height, wide ? 300 : 240)
        if (h > mh * (i ? 1.2 : 1)) {
          mh = h
          region = c
        }
      }
      const hasMark = !!region && mh >= (wide ? 150 : 140)

      const ptsA: Pt[] = []
      let touch: Pt = [xR, domeY]
      let exitSide: Side = 'L'
      /** down the right-hand margin, round under, and up onto the arch's right side and over it */
      const underAndOver = () => {
        const ru = Math.max(6, Math.min(36, (R - xR) / 2))
        const last = ptsA[ptsA.length - 1]
        const yU = Math.max(domeY + 56, last[1] + 2 * ru + 50)
        const cx = xR + ru
        if (R - (cx + ru) > 10) {
          const y1 = yU - 120
          if (y1 > last[1] + 20) ptsA.push(...runPts(last, [R, y1], 120), [R, y1])
          ptsA.push([cx + ru + (R - cx - ru) * 0.3, yU - 36])
        } else ptsA.push(...runPts(last, [R, yU], 120))
        ptsA.push([cx + ru, yU], ...arcPts(cx, yU, ru, 0, Math.PI, 8).slice(1))
        touch = [xR, yU]
        ptsA.push(...runPts(touch, [xR, domeY], 60), [xR, domeY])
        ptsA.push(...arcPts(acx, domeY, rr, Math.PI * 2, Math.PI, 28).slice(1))
        exitSide = 'L'
      }
      if (hasMark && region) {
        const mcx = region.left + region.width / 2
        const mTop = wide
          ? Math.min(Math.max(region.top, domeY + 40 - MARK_EXIT * mh), region.top + region.height - mh)
          : region.top + (region.height - mh) / 2
        for (const [u, v] of markLine()) ptsA.push([mcx + u * mh, mTop + v * mh])
        const exit = ptsA[ptsA.length - 1]
        if (wide) {
          // across to the arch, meeting its outline as it rises, and on over the dome
          const yT = Math.max(a.top + a.width * 0.12, exit[1] + 18)
          if (yT >= domeY) {
            touch = [xL, yT]
            ptsA.push(...hermite(exit, [1, 0], touch, [0, -1], 12))
            if (yT > domeY + 4) ptsA.push(...runPts(touch, [xL, domeY], 50), [xL, domeY])
            ptsA.push(...arcPts(acx, domeY, rr, Math.PI, Math.PI * 2, 28).slice(1))
          } else {
            const th = Math.PI + Math.asin(Math.min(1, (domeY - yT) / rr))
            touch = [acx + rr * Math.cos(th), domeY + rr * Math.sin(th)]
            ptsA.push(...hermite(exit, [1, 0], touch, [-Math.sin(th), Math.cos(th)], 12))
            ptsA.push(...arcPts(acx, domeY, rr, th, Math.PI * 2, Math.max(8, Math.round(((Math.PI * 2 - th) / Math.PI) * 28))).slice(1))
          }
          exitSide = 'R'
        } else {
          const rq = Math.max(8, Math.min(28, (R - exit[0]) * 0.8))
          ptsA.push(...runPts(exit, [R - rq, exit[1]], 50), [R - rq, exit[1]])
          ptsA.push(...arcPts(R - rq, exit[1] + rq, rq, -Math.PI / 2, 0, 5).slice(1))
          underAndOver()
        }
      } else {
        // no room for the mark: the thread's free end lies at the top of the right-hand margin
        ptsA.push([R, navBottom + 26])
        underAndOver()
      }
      // down the arch's far side, and out to the margin
      const ex = exitSide === 'R' ? xR : xL
      const toward = exitSide === 'R' ? 1 : -1
      const bottom = a.top + a.height
      const side0 = gx(exitSide)
      const foot = bottom - Math.min(60, a.height * 0.15)
      ptsA.push(...runPts([ex, domeY], [ex, foot], 110), [ex, foot])
      ptsA.push([ex + toward * (mobile ? 2 : 16), bottom + (mobile ? 24 : 40)])
      ptsA.push([(ex + side0) / 2, Math.max(bottom + 60, heroBottom - 20)], [side0 - toward * 4, Math.max(bottom + 80, heroBottom + 70)])
      const yDown = Math.min(Math.max(bottom + 180, heroBottom + 170), pregTop - 40)
      ptsA.push([side0, yDown], ...runPts([side0, yDown], [side0, pregTop + 24], 200), [side0, pregTop + 24])
      const cA = buildCurve(ptsA)
      const sTouch = lengthNear(cA, touch[0], touch[1])
      const sArc = Math.max(sTouch, lengthNear(cA, ex, domeY))

      // ======== the pinned pregnancy view: a lane in the pinned view's own coordinates ========
      const pinned = (lane.closest('.sticky') as HTMLElement | null) ?? preg
      const inner = pinned.getBoundingClientRect()
      const laneH = pinned.offsetHeight
      const laneW = inner.width
      const st = stage.getBoundingClientRect()
      const sx = st.left - inner.left
      const sty = st.top - inner.top
      lane.style.left = `${-sx}px`
      lane.style.top = `${-sty}px`
      lane.style.width = `${laneW}px`
      lane.style.height = `${laneH}px`
      lane.width = Math.max(1, Math.round(laneW * dpr))
      lane.height = Math.max(1, Math.round(laneH * dpr))
      const { VB_W, VB_H, CX, CY, A: RA, B: RB, BAND: RBAND } = RING_GEOM
      const kx = st.width / VB_W
      const ky = st.height / VB_H
      const rcx = sx + CX * kx
      const rcy = sty + CY * ky
      const lowEdge = (RBAND / 2) * ky + 4
      const onBand = (th: number): Pt => [rcx + RA * kx * Math.cos(th), rcy + RB * ky * Math.sin(th) + lowEdge]
      const fromLeft = exitSide === 'L'
      const thStart = fromLeft ? Math.PI : 0
      const thEnd = fromLeft ? 0 : Math.PI
      const side1 = gx(exitSide)
      const [e1x, e1y] = onBand(thStart)
      const sp: Pt[] = [
        [side1, -24],
        [side1, Math.max(14, (e1y - 70) * 0.5)],
      ]
      if (Math.abs(e1x - side1) > 40) sp.push([side1 + (e1x - side1) * 0.55, e1y - 64], [e1x, e1y - 24])
      sp.push([e1x, e1y])
      // along the lower edge of the band's front, as the weeks turn
      for (let i = 1; i <= 48; i++) sp.push(onBand(thStart + ((thEnd - thStart) * i) / 48))
      const [e2x, e2y] = onBand(thEnd)
      const other: Side = exitSide === 'L' ? 'R' : 'L'
      const side2 = gx(other)
      const dir2 = other === 'R' ? 1 : -1
      // the band leaves its far end heading up: the thread lifts off it, then falls to the margin
      if (Math.abs(side2 - e2x) > 40)
        sp.push([e2x + dir2 * 6, e2y - 12], [e2x + dir2 * Math.min(30, Math.abs(side2 - e2x) * 0.3), e2y - 14], [e2x + (side2 - e2x) * 0.7, e2y + 8])
      sp.push([side2, e2y + (laneH - e2y) * 0.45], [side2, laneH + 24])
      const cS = buildCurve(sp)
      const s1 = lengthNear(cS, e1x, e1y)
      const s2 = lengthNear(cS, e2x, e2y)
      const stageBox: Box = { left: sx, top: sty, width: st.width, height: st.height }
      // the ring's coils, wound from the end the thread arrives at
      const count = mobile ? 56 : 88
      const coils = coilStrokes(
        count,
        (u) => {
          const th = thStart + (thEnd - thStart) * u
          const x = (CX + RA * Math.cos(th)) / VB_W
          const y = CY + RB * Math.sin(th)
          return [x, (y - RBAND / 2 - 2) / VB_H, x, (y + RBAND / 2 + 2) / VB_H]
        },
        5,
      )
      ringForm = new Formation(coils, {
        flight: 0.22,
        landed: 0.8,
        width: mobile ? 0.75 : 0.9,
        // each fibre travels along the band from the thread's tip, winding round it as it goes
        via: (i, tau, fx, fy) => {
          const target = (i + 0.5) / count
          const u = ringSrcU + (target - ringSrcU) * tau
          const th = thStart + (thEnd - thStart) * u
          const x = stageBox.left + ((CX + RA * Math.cos(th)) / VB_W) * stageBox.width
          const y0 = stageBox.top + ((CY + RB * Math.sin(th)) / VB_H) * stageBox.height
          const turns = 1 + 2.5 * Math.abs(target - ringSrcU)
          const y = y0 + Math.sin(tau * turns * Math.PI * 2) * (RBAND / 2) * ky
          const k0 = smooth(0, 0.14, tau)
          return [fx + (x - fx) * k0, fy + (y - fy) * k0]
        },
      })

      // ======== below the pinned view: explore, reviews, booking, footer ========
      let side: Side = other
      const ptsB: Pt[] = [
        [gx(side), pregBottom - 24],
        [gx(side), pregBottom + 90],
      ]
      const last = () => ptsB[ptsB.length - 1]
      const down = (y: number) => {
        if (y <= last()[1] + 4) return
        const to: Pt = [gx(side), y]
        ptsB.push(...runPts(last(), to, 200), to)
      }
      // explore: a line under "one step away", then on through the open space
      const accent = explore?.querySelector<HTMLElement>('h2 em')
      const cards = explore?.querySelector<HTMLElement>('ul')
      if (accent && cards) {
        const ab = docBox(accent)
        const uy = ab.top + ab.height + 3
        const xa = ab.left - 6
        const xb = ab.left + ab.width + 10
        const cardsTop = docBox(cards).top
        const r2 = 26
        down(uy - r2 - 40)
        if (side === 'L') {
          ptsB.push([L, uy - r2], ...arcPts(L + r2, uy - r2, r2, Math.PI, Math.PI / 2, 5).slice(1))
          const x0 = L + r2
          for (let x = x0 + 50; x < xb - 20; x += 50) ptsB.push([x, uy + Math.sin(x * 0.045) * 0.7 + (x - x0) * 0.012])
          ptsB.push([xb, uy + (xb - x0) * 0.012 + 1])
          const yb = last()[1]
          ptsB.push([xb + 70, yb + 10], [(xb + R) / 2, yb + (cardsTop - yb) * 0.45], [R - 34, cardsTop - 40], [R, cardsTop - 4])
          side = 'R'
        } else {
          ptsB.push([R, uy - r2], ...arcPts(R - r2, uy - r2, r2, 0, Math.PI / 2, 5).slice(1))
          const x0 = R - r2
          const xe = Math.max(xa, L + r2)
          for (let x = x0 - 50; x > xe + 20; x -= 50) ptsB.push([x, uy + Math.sin(x * 0.045) * 0.7 + (x0 - x) * 0.012])
          const ye = uy + (x0 - xe) * 0.012 + 1
          ptsB.push([xe, ye])
          if (xe - L > r2 + 4) ptsB.push(...runPts([xe, ye], [L + r2, ye], 60), [L + r2, ye])
          ptsB.push(...arcPts(L + r2, ye + r2, r2, -Math.PI / 2, -Math.PI, 5).slice(1))
          side = 'L'
          down(cardsTop)
        }
      }
      // reviews: a hand-drawn ring round the rating
      if (badge) {
        const bb = docBox(badge)
        const h2 = badge.closest('section')?.querySelector<HTMLElement>('h2')
        const h2b = h2 ? docBox(h2) : null
        const bcx = bb.left + bb.width / 2
        const bcy = bb.top + bb.height / 2
        const bside: Side = bcx > W / 2 ? 'R' : 'L'
        const rx = bb.width / 2 + (mobile ? 14 : 22)
        const ry = bb.height / 2 + (mobile ? 12 : 16)
        const sideX = bside === 'R' ? bcx + rx : bcx - rx
        if (bside !== side) {
          // over to the rating's side, in the gap above it
          const loopTop = bcy - ry
          const h2Bottom = h2b ? h2b.top + h2b.height : -Infinity
          const crossY = h2Bottom < loopTop - 24 ? (h2Bottom + loopTop) / 2 : loopTop - 20
          down(crossY - 30)
          const dir = bside === 'R' ? 1 : -1
          const from: Pt = [gx(side) + dir * 30, crossY]
          const to: Pt = [sideX + dir * 24, crossY]
          ptsB.push(from, ...runPts(from, to, 120), to)
          side = bside
        } else down(bcy - ry - 46)
        const ccw = bside === 'L'
        const a0 = ccw ? Math.PI : 0
        for (let i = 0; i <= 32; i++) {
          const f = i / 32
          const ang = a0 + (ccw ? -1 : 1) * f * (Math.PI * 2 + 0.5)
          const grow = 1 + 0.08 * f
          ptsB.push([bcx + Math.cos(ang) * rx * grow, bcy + Math.sin(ang) * ry * grow])
        }
        ptsB.push([gx(side) + (side === 'R' ? -8 : 8), bcy + ry + 50], [gx(side), bcy + ry + 120])
      }
      // booking: the thread runs down close beside the photograph
      if (booking) {
        const pb = docBox(booking)
        const near = side === 'R' ? pb.left + pb.width > W * 0.55 : pb.left < W * 0.45
        if (near && pb.height > 80) {
          const fx = side === 'R' ? Math.min(R, pb.left + pb.width + 16) : Math.max(L, pb.left - 16)
          down(pb.top - 100)
          ptsB.push([fx + (gx(side) - fx) * 0.4, pb.top - 34], [fx, pb.top + 26])
          ptsB.push(...runPts([fx, pb.top + 26], [fx, pb.top + pb.height - 26], 120), [fx, pb.top + pb.height - 26])
          ptsB.push([fx + (gx(side) - fx) * 0.45, pb.top + pb.height + 40], [gx(side), pb.top + pb.height + 110])
        }
      }
      // the footer: down the margin, a turn into the gap above the logo, along it, and a turn down
      // onto the mark's head
      const lb = docBox(logo)
      const headPt: Pt = [lb.left + lb.width * 0.1444, lb.top + lb.height * 0.01]
      const sweepY = lb.top - (mobile ? 34 : 56)
      const sweepY2 = sweepY + 10
      const rad = mobile ? 16 : 26
      const gx0 = gx(side)
      const toHead = headPt[0] > gx0 ? 1 : -1
      down(sweepY - rad)
      ptsB.push(...arcPts(gx0 + toHead * rad, sweepY - rad, rad, toHead > 0 ? Math.PI : 0, Math.PI / 2, 6).slice(1))
      const startX = gx0 + toHead * rad
      const turnX = headPt[0] - toHead * rad
      if ((turnX - startX) * toHead > 4) ptsB.push(...runPts([startX, sweepY], [turnX, sweepY2], 140), [turnX, sweepY2])
      ptsB.push(...arcPts(turnX, sweepY2 + rad, rad, -Math.PI / 2, toHead > 0 ? 0 : -Math.PI, 6).slice(1))
      ptsB.push(headPt)
      const cB = buildCurve(ptsB)

      const piece = (c: Curve, seed: number, keep?: Piece): Piece => ({
        c,
        t: new FibreThread(c, { ...look, seed }),
        shown: keep ? Math.min(keep.shown, c.length) : 0,
        drawn: -1,
      })
      const A = piece(cA, 7, b?.A)
      const S = piece(cS, 31, b?.S)
      const B = piece(cB, 19, b?.B)

      prepareHero(a, [(touch[0] - a.left) / a.width, (touch[1] - a.top) / a.height])
      prepareLogo(lb)

      // ======== page tiles: canvases in the page, each only as wide as what it holds ========
      const heroRegion: Box = { left: Math.min(a.left - 150, touch[0] - 70), top: a.top - 150, width: 0, height: a.height + 300 }
      heroRegion.width = a.left + a.width + 150 - heroRegion.left
      const logoRegion: Box = { left: lb.left - 60, top: lb.top - 180, width: lb.width + 120, height: lb.height + 330 }
      const tiles: Tile[] = []
      // a tile's left edge sits on a whole device pixel (a multiple of 4 px does at any common
      // zoom); its right edge stops at the screen's, or the page would scroll sideways
      const maxX = W
      for (let y0 = 0; y0 < docH; y0 += BAND) {
        const y1 = Math.min(docH, y0 + BAND)
        let lo = Infinity
        let hi = -Infinity
        for (const c of [cA, cB])
          for (let i = 0; i < c.n; i += 2)
            if (c.y[i] > y0 - 50 && c.y[i] < y1 + 50) {
              lo = Math.min(lo, c.x[i])
              hi = Math.max(hi, c.x[i])
            }
        for (const r of [heroRegion, logoRegion])
          if (r.top < y1 && r.top + r.height > y0) {
            lo = Math.min(lo, r.left)
            hi = Math.max(hi, r.left + r.width)
          }
        if (lo > hi) continue
        const x0 = Math.max(0, Math.floor((lo - 50) / 4) * 4)
        const x1 = Math.min(maxX, Math.ceil((hi + 50) / 4) * 4)
        if (x1 > x0) tiles.push({ x0, y0, x1, y1, cv: null, ctx: null, dirty: null })
      }

      b = {
        W,
        H,
        docH,
        A,
        S,
        B,
        sTouch,
        sArc,
        s1,
        s2,
        pregTop,
        pregBottom,
        pin: Math.max(1, pregBox.height - laneH),
        laneW,
        laneH,
        stageBox,
        thStart,
        thEnd,
        headY: headPt[1],
        tiles,
        heroRegion,
        logoRegion,
      }
      snap = true
      laneFull = true
      wrapTo = -1 // a wrap under way goes on along the new route
      if (reduced) {
        A.shown = cA.length
        S.shown = cS.length
        B.shown = cB.length
        paint()
        paintLane()
      }
    }

    // ---------- drawing ----------
    const ensure = (t: Tile) => {
      if (t.cv) return
      const cv = document.createElement('canvas')
      const w = t.x1 - t.x0
      const h = t.y1 - t.y0
      cv.width = Math.max(1, Math.round(w * dpr))
      cv.height = Math.max(1, Math.round(h * dpr))
      cv.style.cssText = `position:absolute;left:${t.x0}px;top:${t.y0}px;width:${w}px;height:${h}px`
      layer.append(cv)
      t.cv = cv
      t.ctx = cv.getContext('2d')
    }
    const release = (t: Tile) => {
      if (!t.cv) return
      t.cv.width = 0
      t.cv.height = 0
      t.cv.remove()
      t.cv = null
      t.ctx = null
      t.dirty = null
    }
    /** marks a part of the page as needing to be drawn again */
    const markBox = (x0: number, y0: number, x1: number, y1: number) => {
      if (!b) return
      for (const t of b.tiles) {
        if (x0 >= t.x1 || x1 <= t.x0 || y0 >= t.y1 || y1 <= t.y0) continue
        const r: [number, number, number, number] = [Math.max(t.x0, x0), Math.max(t.y0, y0), Math.min(t.x1, x1), Math.min(t.y1, y1)]
        t.dirty = t.dirty ? [Math.min(t.dirty[0], r[0]), Math.min(t.dirty[1], r[1]), Math.max(t.dirty[2], r[2]), Math.max(t.dirty[3], r[3])] : r
      }
    }
    /** the box a stretch of thread (between two drawn lengths) can have changed in */
    const rangeBox = (p: Piece, s0: number, s1: number): [number, number, number, number] | null => {
      const c = p.c
      const lo = Math.max(0, Math.floor((Math.min(s0, s1) - 50) / c.step))
      const hi = Math.min(c.n - 1, Math.ceil((Math.max(s0, s1) + 12) / c.step))
      let x0 = Infinity
      let y0 = Infinity
      let x1 = -Infinity
      let y1 = -Infinity
      for (let i = lo; i <= hi; i++) {
        x0 = Math.min(x0, c.x[i])
        x1 = Math.max(x1, c.x[i])
        y0 = Math.min(y0, c.y[i])
        y1 = Math.max(y1, c.y[i])
      }
      return x0 > x1 ? null : [x0 - DIRTY, y0 - DIRTY, x1 + DIRTY, y1 + DIRTY]
    }
    const tipOf = (p: Piece): Source => {
      const [x, y, nx, ny] = frameAt(p.c, p.shown)
      return { x, y, nx, ny }
    }
    /** clears and redraws a rectangle of a canvas (page coordinates x0..y1, origin ox oy) */
    const redraw = (
      ctx: CanvasRenderingContext2D,
      cw: number,
      ch: number,
      ox: number,
      oy: number,
      [x0, y0, x1, y1]: [number, number, number, number],
      body: (clip: [number, number, number, number]) => void,
    ) => {
      const px0 = Math.max(0, Math.floor((x0 - ox) * dpr))
      const py0 = Math.max(0, Math.floor((y0 - oy) * dpr))
      const px1 = Math.min(cw, Math.ceil((x1 - ox) * dpr))
      const py1 = Math.min(ch, Math.ceil((y1 - oy) * dpr))
      if (px1 <= px0 || py1 <= py0) return
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(px0, py0, px1 - px0, py1 - py0)
      ctx.save()
      ctx.beginPath()
      ctx.rect(px0, py0, px1 - px0, py1 - py0)
      ctx.clip()
      ctx.setTransform(dpr, 0, 0, dpr, -ox * dpr, -oy * dpr)
      body([ox + px0 / dpr - DIRTY, oy + py0 / dpr - DIRTY, ox + px1 / dpr + DIRTY, oy + py1 / dpr + DIRTY])
      ctx.restore()
    }

    const paint = () => {
      const bb = b
      if (!bb) return
      const sy = window.scrollY
      const near0 = sy - bb.H * 0.8
      const near1 = sy + bb.H * 1.8
      const heroOn = !!heroForm && heroK > 0 && heroK < 1
      const logoOn = !!logoForm && logoK > 0 && logoK < 1
      let heroComposed = false
      let logoComposed = false
      for (const t of bb.tiles) {
        if (t.y1 < near0 || t.y0 > near1) {
          release(t)
          continue
        }
        if (!t.cv) {
          ensure(t)
          t.dirty = [t.x0, t.y0, t.x1, t.y1]
        }
        const ctx = t.ctx
        if (!t.dirty || !ctx || !t.cv) continue
        const rect = t.dirty
        t.dirty = null
        redraw(ctx, t.cv.width, t.cv.height, t.x0, t.y0, rect, (clip) => {
          const [cx0, cy0, cx1, cy1] = clip
          const hits = (r: Box) => r.left < cx1 && r.left + r.width > cx0 && r.top < cy1 && r.top + r.height > cy0
          const heroHere = heroOn && hits(bb.heroRegion)
          const logoHere = logoOn && hits(bb.logoRegion)
          // the objects being made, under the thread
          if (heroHere && heroForm) {
            if (!heroComposed) compose(heroForm, heroK)
            heroComposed = true
            drawObject(ctx, heroForm)
          }
          if (logoHere && logoForm) {
            if (!logoComposed) compose(logoForm, logoK)
            logoComposed = true
            drawObject(ctx, logoForm)
          }
          // the thread above the pinned view, and below it
          if (cy0 < bb.pregTop) {
            ctx.save()
            ctx.beginPath()
            ctx.rect(cx0, cy0, cx1 - cx0, bb.pregTop - cy0)
            ctx.clip()
            bb.A.t.draw(ctx, bb.A.shown, { clip, freeStart: true, unravel: heroUnravel })
            ctx.restore()
          }
          if (cy1 > bb.pregBottom) {
            ctx.save()
            ctx.beginPath()
            ctx.rect(cx0, bb.pregBottom, cx1 - cx0, cy1 - bb.pregBottom)
            ctx.clip()
            bb.B.t.draw(ctx, bb.B.shown, { clip, unravel: logoUnravel, tipFray: 1 })
            ctx.restore()
          }
          // and the fibres leaving its tip
          if (heroHere && heroForm) drawFibres(ctx, heroForm, heroK, tipOf(bb.A))
          if (logoHere && logoForm) drawFibres(ctx, logoForm, logoK, tipOf(bb.B))
        })
      }
    }

    const paintLane = () => {
      const bb = b
      if (!bb) return
      const rect: [number, number, number, number] | null = laneFull ? [0, 0, bb.laneW, bb.laneH] : laneDirty
      laneFull = false
      laneDirty = null
      if (!rect) return
      redraw(lctx, lane.width, lane.height, 0, 0, rect, (clip) => {
        bb.S.t.draw(lctx, bb.S.shown, { clip, unravel: ringUnravel })
        if (ringForm && ringK > 0 && ringK < 1) ringForm.draw(lctx, ringK, bb.stageBox, tipOf(bb.S))
      })
    }

    // ---------- every frame ----------
    let raf = 0
    let last = performance.now()
    let prevHeroK = -1
    let prevRingK = -1
    let prevLogoK = -1
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const bb = b
      if (!bb) return
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const sy = window.scrollY
      const H = bb.H
      const maxScroll = Math.max(1, bb.docH - H)
      // near the end the head slides to the bottom of the screen, so the thread can finish
      const endE = clamp01((sy - (maxScroll - 0.6 * H)) / (0.6 * H))
      const head = sy + H * (HEAD + (1 - HEAD) * endE)
      const ease = 1 - Math.exp(-dt * 9)
      const move = (p: Piece, target: number, cap = MAX_SPEED) => {
        if (snap) {
          p.shown = target
          return
        }
        const lim = cap * dt
        let next = p.shown + (target - p.shown) * ease
        if (next > p.shown + lim) next = p.shown + lim
        else if (next < p.shown - lim) next = p.shown - lim
        if (Math.abs(target - next) < 0.05) next = target
        p.shown = next
      }
      const rate = (k: number, target: number, perS: number) => (snap ? target : k + Math.max(-perS * dt, Math.min(perS * dt, target - k)))
      const loosen = (k: number) => smooth(0, 0.15, k) * (1 - smooth(0.8, 1, k))

      // ---- the hero: the thread draws the mark and reaches the arch in its own time, and its
      // fibres paint the photograph; from then on it follows the scroll
      heroUnravel = 0
      if (!heroDone) {
        if (readyAt.current) {
          const rush = sy > 0.3 * H ? 5 : 1 // the visitor has scrolled on: finish quickly
          introT += dt * rush
          const dur = Math.min(3.4, Math.max(1.4, bb.sTouch / PEN))
          const p = penEase(clamp01((introT - 0.15) / dur))
          bb.A.shown = bb.sTouch * p
          if (p >= 1 && heroK < 1) {
            if (heroForm) formT += dt * rush
            else if (introT > dur + 4) formT = FORM_S // the photograph never loaded: let it be
            heroK = clamp01(formT / FORM_S)
            heroUnravel = loosen(heroK)
          } else if (p >= 1) {
            // the photograph made, the thread runs on round the arch, in its own time (on a phone
            // the dome is below the head line, and would otherwise wait for a scroll)
            if (wrapTo < 0) wrapTo = Math.min(bb.A.c.length, Math.max(bb.sArc, lengthAtY(bb.A.c, head)))
            wrapT += dt * rush
            const wd = Math.max(0.6, (wrapTo - bb.sTouch) / PEN)
            bb.A.shown = bb.sTouch + (wrapTo - bb.sTouch) * penEase(clamp01(wrapT / wd))
            if (wrapT >= wd) {
              heroDone = true
              capT = 2
            }
          }
        }
      } else {
        heroK = 1
        if (capT > 0) capT -= dt
        // never taken back off the arch it has gone round
        move(bb.A, Math.max(bb.sArc, lengthAtY(bb.A.c, head)), capT > 0 ? PEN * 1.6 : MAX_SPEED)
      }

      // ---- the pinned view: down to the ring, its coils, then along the band as the weeks turn
      const u = sy - bb.pregTop
      const tS1 = clamp01((u + HEAD * H) / ((HEAD - 0.1) * H))
      const tS2 = clamp01(u / bb.pin)
      const tS3 = clamp01((u - bb.pin) / ((1 - HEAD) * H))
      move(bb.S, bb.s1 * tS1 + (bb.s2 - bb.s1) * tS2 + (bb.S.c.length - bb.s2) * tS3)
      ringSrcU = clamp01((bb.S.shown - bb.s1) / Math.max(1, bb.s2 - bb.s1))
      ringK = rate(ringK, bb.S.shown >= bb.s1 - 2 ? clamp01((u + 0.1 * H) / (0.42 * H)) : 0, 1.4)
      ringUnravel = ringK > 0 && ringK < 1 ? loosen(ringK) : 0

      // ---- below it, to the footer, where its fibres embroider the logo
      move(bb.B, lengthAtY(bb.B.c, head))
      const arrived = bb.B.shown >= bb.B.c.length - 2
      logoK = logoForm ? rate(logoK, arrived ? clamp01((head - bb.headY) / (Math.max(60, bb.docH - bb.headY) * 0.85)) : 0, 1.2) : 0
      logoUnravel = logoK > 0 && logoK < 1 ? loosen(logoK) : 0

      // ---- what changed
      for (const p of [bb.A, bb.B]) {
        if (p.drawn >= 0 && Math.abs(p.shown - p.drawn) < 0.15) continue
        const r = rangeBox(p, p.drawn < 0 ? 0 : p.drawn, p.shown)
        if (r) markBox(...r)
        p.drawn = p.shown
      }
      if (heroK !== prevHeroK || (heroK > 0 && heroK < 1)) {
        const r = bb.heroRegion
        markBox(r.left, r.top, r.left + r.width, r.top + r.height)
        prevHeroK = heroK
      }
      if (logoK !== prevLogoK || (logoK > 0 && logoK < 1)) {
        const r = bb.logoRegion
        markBox(r.left, r.top, r.left + r.width, r.top + r.height)
        prevLogoK = logoK
      }
      paint()
      // an object not being made needs no canvases (it is either not begun, or on the page)
      if (heroK <= 0 || heroK >= 1) dropCanvases(heroForm)
      if (logoK <= 0 || logoK >= 1) dropCanvases(logoForm)
      if (ringK !== prevRingK || (ringK > 0 && ringK < 1)) {
        laneFull = true
        prevRingK = ringK
      }
      if (bb.S.drawn < 0 || Math.abs(bb.S.shown - bb.S.drawn) >= 0.15) {
        const r = rangeBox(bb.S, bb.S.drawn < 0 ? 0 : bb.S.drawn, bb.S.shown)
        if (r) laneDirty = laneDirty ? [Math.min(laneDirty[0], r[0]), Math.min(laneDirty[1], r[1]), Math.max(laneDirty[2], r[2]), Math.max(laneDirty[3], r[3])] : r
        bb.S.drawn = bb.S.shown
      }
      if (sy + H > bb.pregTop - 50 && sy < bb.pregBottom + 50) paintLane()

      // ---- hand the finished objects over to the page (they are identical, pixel for pixel)
      setOpacity(arch, smooth(0.965, 1, heroK))
      setOpacity(archShadow, smooth(0.7, 1, heroK))
      setOpacity(logo, smooth(0.965, 1, logoK))
      if (ringK >= 1) ringMask('', frontClip)
      else if (ringK <= 0) ringMask(HIDE_RING, NO_FACE)
      else {
        // the ring appears just behind the coils being laid
        const { CX, A: RA, PAD, RING_W } = RING_GEOM
        const uRev = clamp01((ringK - 0.19) / 0.733 - 0.02)
        const th = bb.thStart + (bb.thEnd - bb.thStart) * uRev
        const frac = ((CX + RA * Math.cos(th) + PAD) / RING_W) * 100
        const fromLeft = bb.thStart > 1
        // the glass is cut where the sweep's soft edge ends
        const xe = ((fromLeft ? frac + 2 : frac - 2) / 100) * RING_W - PAD
        const the = Math.acos(Math.max(-1, Math.min(1, (xe - CX) / RA)))
        ringMask(
          fromLeft
            ? `linear-gradient(90deg, #000 ${(frac - 3).toFixed(2)}%, transparent ${(frac + 2).toFixed(2)}%)`
            : `linear-gradient(270deg, #000 ${(100 - frac - 3).toFixed(2)}%, transparent ${(100 - frac + 2).toFixed(2)}%)`,
          fromLeft ? frontFace(the, Math.PI) : frontFace(0, the),
        )
      }
      snap = false
    }

    // ---------- rebuild on any change of layout ----------
    let timer = 0
    const schedule = () => {
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        if (!disposed) build()
      }, 140)
    }
    rebuild.current = schedule
    const ro = new ResizeObserver(schedule)
    ro.observe(document.body)
    // a phone's address bar showing or hiding changes only the height: the layout is in svh
    // units and does not move, so only the head line needs the new height
    const onResize = () => {
      if (b && document.documentElement.clientWidth === b.W) b.H = window.innerHeight
      else schedule()
    }
    window.addEventListener('resize', onResize)
    // without motion, the tiles near the screen are drawn as the page scrolls
    const onScroll = () => paint()
    if (reduced) window.addEventListener('scroll', onScroll, { passive: true })
    document.fonts?.ready.then(schedule)
    logoImg.onload = schedule
    logoImg.src = logo.currentSrc || logo.src
    if (archImg && !archImg.complete) archImg.addEventListener('load', schedule, { once: true })
    build()
    if (!reduced) raf = requestAnimationFrame(frame)

    return () => {
      disposed = true
      rebuild.current = null
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      ro.disconnect()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll)
      archImg?.removeEventListener('load', schedule)
      logoImg.onload = null
      for (const t of b?.tiles ?? []) release(t)
      dropCanvases(heroForm)
      dropCanvases(logoForm)
      layer.remove()
      lctx.setTransform(1, 0, 0, 1, 0, 0)
      lctx.clearRect(0, 0, lane.width, lane.height)
      lane.width = 0
      lane.height = 0
      lane.removeAttribute('style')
      setOpacity(arch, 1)
      setOpacity(archShadow, 1)
      setOpacity(logo, 1)
      ringMask('', frontClip)
    }
  }, [reduced])

  return null
}
