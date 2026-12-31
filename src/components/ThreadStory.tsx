import { useEffect, useRef } from 'react'
import { arcPts, buildCurve, clamp01, easeInOut, frameAt, lengthAtY, lengthNear, runPts, smooth, type Curve, type Pt } from '../lib/thread/curve'
import { FibreThread } from '../lib/thread/fibre'
import { coilStrokes, Formation, stitchStrokes, type Box, type FormOptions, type Source, type Strokes } from '../lib/thread/weave'
import { MILESTONES as STAGES } from '../lib/thread/milestones'
import { usePrefersReducedMotion } from '../lib/hooks'
import { RING_GEOM } from './PregnancyWeeks'

/*
 * The Living Thread: one physical thread, from the first screen of the home page to the last.
 *
 *   hero ─ the thread draws the Medwell mark, one line, and its fibres embroider the whole logo,
 *          which then rises to its place in the bar. The thread runs on along a line at the foot
 *          of the screen, and there, one after another, it takes the shape of a baby at four
 *          stages of a pregnancy, holds it, and lets it go, again and again
 *   pregnancy (pinned) ─ its fibres wind the trimester ring, and it runs along the band as the
 *          weeks turn
 *   explore ─ it underlines "one step away"         reviews ─ it rings the rating
 *   booking ─ it runs down beside the photograph    footer ─ its fibres embroider the logo
 *
 * Past the hero, the thread is drawn to the "head", a line 62% down the screen, so it is laid
 * just ahead of where you read and taken back up as you scroll up. Nothing is pinned or hijacked.
 * It is drawn on canvases that are part of the page (so it scrolls with the page, never a frame
 * behind) and on one inside the pinned view.
 */

type Side = 'L' | 'R'
type Phase = 'wait' | 'intro' | 'glide' | 'cycle'

/** the opening has run (or been passed over) on this page: it never runs twice */
let openingDone = false

const HEAD = 0.62
const BAND = 800 // height of one page tile
const PEN = 640 // px/s: how fast the thread draws the mark
const RUN = 1150 // px/s: how fast it then runs along the line
const ACCEL = 2600 // px/s²: how quickly the pen gathers speed, and slows
const MAX_SPEED = 2600 // px/s: the fastest the thread is ever laid down or taken up
const DIRTY = 44 // how far the thread's fray and hairs reach beyond its centreline
const LOGO_S = 2.0 // seconds the fibres take to embroider the logo
const GLIDE_S = 1.25 // seconds the logo takes to rise to the bar
// the shapes along the line: each forms, is held, is let go, and the line rests a moment
// the stages are laid by the visitor's scrolling, at the top of the page: this much scroll each
const STAGE_PX = 400 // px of wheel per stage (about four notches of a mouse wheel)
const FORM_PART = 0.72
const LOGO_W = 1212 / 386 // the logo's width, in its heights
const INTRO_FLIGHT = 0.05 // how much of the logo's making each fibre's flight takes

/** A layout box in page coordinates, ignoring transforms (reveal animations move things only visually). */
// ---- the shapes the cord makes on its way down the page, each one a moment of care ----

/** A loop knot, hanging from (x, y): the cord comes down, turns back up on itself, crosses over and
 *  goes on down. `dir` is the side the loop swings to (+1 right, -1 left). A promise, tied. */
function loopKnot(x: number, y: number, dir: number, a = 15, b = 32): Pt[] {
  const out: Pt[] = []
  // a prolate cycloid stood on end: y = a t − b sin t, x = b cos t, from t = π to 3π (one loop)
  const x0 = b * Math.cos(Math.PI)
  const y0 = a * Math.PI - b * Math.sin(Math.PI)
  for (let i = 0; i <= 36; i++) {
    const t = Math.PI + (2 * Math.PI * i) / 36
    out.push([x + dir * (b * Math.cos(t) - x0), y + (a * t - b * Math.sin(t)) - y0])
  }
  return out
}

/** A heart round a box, drawn from the dip between its lobes, round, and back to it. */
function heartAround(box: Box, pad: number): Pt[] {
  const cx = box.left + box.width / 2
  const cy = box.top + box.height / 2
  // the classic heart: x = 16 sin³t, y = −(13 cos t − 5 cos 2t − 2 cos 3t − cos 4t); its widest
  // part (|x| = 16) sits a little above its middle, so the box goes there
  const sx = (box.width / 2 + pad) / 15
  const sy = sx * 0.78
  const out: Pt[] = []
  for (let i = 0; i <= 64; i++) {
    const t = (2 * Math.PI * i) / 64
    const hx = 16 * Math.sin(t) ** 3
    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
    out.push([cx + hx * sx, cy + (hy + 3) * sy])
  }
  return out
}

/** A bow, tied at (x, y): two loops either side of the knot, then one tail hanging away. */
function bowAt(x: number, y: number, w: number, h: number, tailDir: number): Pt[] {
  const out: Pt[] = []
  // a figure of eight on its side (the lemniscate of Gerono), from its centre round both loops
  for (let i = 0; i <= 48; i++) {
    const t = Math.PI / 2 + (2 * Math.PI * i) / 48
    out.push([x + w * Math.cos(t), y + h * Math.sin(2 * t) * 0.5 * -1])
  }
  // the tail: down and away from the knot, with a little swing
  out.push([x + tailDir * w * 0.25, y + h * 0.7], [x + tailDir * w * 0.45, y + h * 1.25], [x + tailDir * w * 0.42, y + h * 1.7])
  return out
}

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
function hermite(p: Pt, h0: Pt, q: Pt, h1: Pt, n = 10, arm = 0.42): Pt[] {
  const k = Math.hypot(q[0] - p[0], q[1] - p[1]) * arm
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

/** A hand's motion: it starts gently and comes gently to rest. */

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
/*
 * Where the mark sits in the logo (viewBox 62 249 1212 386): its head's centre 175 units from the
 * left, its top 2.2 units down, its height 381.6 units; its right edge at 350.8, and the words
 * beginning at 410.1 (the strapline) and 435 (the name).
 */
const MARK_X = 175 / 386
const MARK_Y = 2.2 / 386
const MARK_H = 381.6 / 386
const MARK_RIGHT = 350.8 / 386
const WORDS_LEFT = 410.1 / 386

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

/** A shape the thread takes on the hero's line, placed on the page. The thread climbs the cord
 *  from the line to the navel, goes round the body, and comes back down, the cord's two strands
 *  twisting round each other. */
interface Figure {
  stage: number
  /** the cord's centre line, from the line up to the navel, and its two strands along it, both
   *  listed from the line up: `up` from the line's point before the shape's place, `down` to the
   *  line's point after it */
  mid: Pt[]
  up: Pt[]
  down: Pt[]
  /** the body's outline, closed, from the navel */
  pts: Pt[]
  /** how much of the forming is the cord's climb (its share of the thread the shape takes) */
  climb: number
  /** how far the climbing loop's round end reaches past the cord's centre line */
  capR: number
  /** index, in the line's points, of the cord's foot (the points either side are its strands' feet) */
  at: number
  /** the place it stands in (shapes that share a place take turns there) */
  slot: number
  /** where the stage's picture lies, once its outline is laid */
  img: Box
  box: Box
  /** where its caption is centred */
  cx: number
}

interface HeroRoute {
  /** where the logo is formed, if there is room (and motion) for it */
  logo: Box | null
  /** the opening's route: the mark and the way down to the line (then the line's own points) */
  intro: Pt[]
  /** on the opening's curve: where the drawn mark ends, and where the line begins */
  sMarkEnd: number
  sJ: number
  /** the line, from two points before its start: along the foot of the screen, then down the margin */
  line: Pt[]
  /** in `line`, the point where it turns down the margin */
  iEnd: number
  /** the texture coordinate of the line's first point */
  offset: number
  /** in `line`, where the opening comes back down onto it (the line proper begins 2 points on) */
  jTurn: number
  /** the stretch of line the thread comes in along, from the margin to where it rises into the
   *  mark (drawn first, as its own piece, while the logo is made) */
  lead: Pt[] | null
  figures: (Figure | null)[]
  bandY: number
  region: Box
  stageBox: Box
}

interface Built {
  W: number
  H: number
  docH: number
  A: Piece
  S: Piece
  B: Piece
  hero: HeroRoute
  /** on A's present curve: where the thread starts, where the line ends at the margin, and where
   *  the shape being formed has been laid to (-1: none) */
  aFrom: number
  sBandEnd: number
  sFront: number
  /** the box the shape on the hero's line (cord, body, loose loop) lies in, if one is there */
  figBox: Rect | null
  /** how much longer A's curve is than the bare line (the shape on it), and the bare line's length */
  aExtra: number
  /** on A's present curve, the line proper's start (J): where the pen counts from */
  aJ: number
  /** the opening's way in from the margin (null without an opening) */
  Lp: Piece | null
  lineLen: number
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

/** x0, y0, x1, y1 */
type Rect = [number, number, number, number]
const lerpPt = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const unitPt = (a: Pt, b: Pt): Pt => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
}
/** n points evenly spaced along a line through pts */
function evenPts(pts: Pt[], n: number): Pt[] {
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const L = cum[cum.length - 1]
  const out: Pt[] = []
  let j = 0
  for (let i = 0; i < n; i++) {
    const s = (L * i) / (n - 1)
    while (j < pts.length - 2 && cum[j + 1] < s) j++
    const seg = cum[j + 1] - cum[j] || 1
    out.push(lerpPt(pts[j], pts[j + 1], clamp01((s - cum[j]) / seg)))
  }
  return out
}

/** The hero's line with the stages laid as far as prog (0..number of stages): every one before
 *  floor(prog) complete, the next frac(prog) of the way formed: first the cord's loop climbs from
 *  the line to the shape, then the outline is laid round, the rest of the loop still loose. Also
 *  gives the index of the laid part's end (-1 if nothing is forming) and the forming one's box. */
function linePoints(h: HeroRoute, prog: number): { pts: Pt[]; front: number; box: Rect | null } {
  const figs = h.figures.filter((f): f is Figure => !!f)
  const done = Math.min(figs.length, Math.floor(prog + 1e-6))
  // the thread makes the shape in the first part of the stage's turn; its picture then takes its place
  const p = done < figs.length ? Math.min(1, (prog - done) / FORM_PART) : 0
  const out: Pt[] = []
  let i = 0
  for (const f of figs.slice(0, done)) {
    out.push(...h.line.slice(i, f.at), ...f.up.slice(1), ...f.pts.slice(1), f.pts[0], ...f.down.slice(1, -1).reverse())
    i = f.at + 1
  }
  const fig = figs[done]
  if (!fig || p <= 0.002) return { pts: out.concat(h.line.slice(i)), front: -1, box: null }
  const { mid, up, down, pts: F } = fig
  const n = mid.length
  out.push(...h.line.slice(i, fig.at)) // as far as the cord's first foot
  const from = out.length - 1
  const push = (q: Pt) => {
    const l = out[out.length - 1]
    if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 0.6) out.push(q)
  }
  let front: number
  if (p < fig.climb) {
    // up the first strand as far as q, round, and down the other
    const q = p / fig.climb
    const f = q * (n - 1)
    const m = Math.min(n - 2, Math.floor(f))
    const fr = f - m
    for (let j = 1; j <= m; j++) push(up[j])
    const U = lerpPt(up[m], up[m + 1], fr)
    const D = lerpPt(down[m], down[m + 1], fr)
    const C = lerpPt(mid[m], mid[m + 1], fr)
    const tg = unitPt(mid[m], mid[m + 1])
    const r = (Math.hypot(U[0] - D[0], U[1] - D[1]) / 2 + fig.capR) * smooth(0, 0.06, q) * (1 - smooth(0.9, 1, q))
    push(U)
    push([C[0] + tg[0] * r, C[1] + tg[1] * r])
    front = out.length - 1
    push(D)
    for (let j = m; j >= 1; j--) push(down[j])
  } else {
    const r = (p - fig.climb) / (1 - fig.climb)
    for (let j = 1; j < n; j++) push(up[j])
    const N = F.length
    const f = Math.min(N, r * N)
    const m = Math.min(N - 1, Math.floor(f))
    const fr = f - m
    for (let j = 1; j <= m; j++) push(F[j])
    const a = F[m]
    const b = F[(m + 1) % N]
    const tip = lerpPt(a, b, fr)
    push(tip)
    front = out.length - 1
    // the loose rest of the loop: leaving along the outline, arriving down the cord
    const nav = F[0]
    const d = Math.hypot(nav[0] - tip[0], nav[1] - tip[1])
    if (d > 3) for (const q of hermite(tip, unitPt(a, b), nav, unitPt(down[n - 1], down[n - 2]), Math.max(2, Math.min(18, Math.round(d / 12))), 0.5)) push(q)
    else push(nav)
    for (let j = n - 2; j >= 1; j--) push(down[j])
  }
  const box: Rect = [Infinity, Infinity, -Infinity, -Infinity]
  for (let j = Math.max(0, from); j < out.length; j++) {
    box[0] = Math.min(box[0], out[j][0])
    box[1] = Math.min(box[1], out[j][1])
    box[2] = Math.max(box[2], out[j][0])
    box[3] = Math.max(box[3], out[j][1])
  }
  // down's first point is the line's point after the shape's place
  return { pts: out.concat(h.line.slice(fig.at + 1)), front, box }
}

/** The line with every stage laid (the still picture, without motion) */
const allFigures = (h: HeroRoute): Pt[] => linePoints(h, h.figures.length).pts

export function ThreadStory({ ready, onReveal }: { ready: boolean; onReveal?: () => void }) {
  const reduced = usePrefersReducedMotion()
  const readyAt = useRef(0)
  const rebuild = useRef<(() => void) | null>(null)
  const reveal = useRef(onReveal)
  useEffect(() => {
    reveal.current = onReveal
  })
  useEffect(() => {
    if (!ready || readyAt.current) return
    readyAt.current = performance.now()
    // the type is in: the layout is final
    rebuild.current?.()
  }, [ready])

  useEffect(() => {
    const hero = document.getElementById('home')
    const heroStage = document.querySelector<HTMLElement>('[data-thread="hero-stage"]')
    const copy = document.querySelector<HTMLElement>('[data-thread="hero-copy"]')
    const navLogo = document.querySelector<HTMLElement>('[data-nav-logo]')
    const captions = Array.from(document.querySelectorAll<HTMLElement>('[data-stage-caption]'))
    const pictures = Array.from(document.querySelectorAll<HTMLElement>('[data-stage-img]'))
    const preg = document.getElementById('pregnancy')
    const lane = document.querySelector<HTMLCanvasElement>('canvas[data-thread-lane="pregnancy"]')
    const stage = document.querySelector<HTMLElement>('[data-thread="stage"]')
    const ring = document.querySelector<HTMLElement>('[data-thread-obj="ring"]')
    const logo = document.querySelector<HTMLImageElement>('[data-thread-obj="logo"]')
    const explore = document.querySelector<HTMLElement>('[data-thread-anchor="explore"]')
    const care = document.querySelector<HTMLElement>('[data-thread-anchor="services"]')
    const badge = document.querySelector<HTMLElement>('[data-thread-anchor="reviews-badge"]')
    const booking = document.querySelector<HTMLElement>('[data-thread-anchor="appointment-photo"]')
    const root = document.documentElement
    /** the bar's logo is shown (the opening is over, or never ran) */
    const showNavLogo = () => root.classList.remove('intro')
    const openingOver = () => {
      openingDone = true
      showNavLogo()
    }
    if (!reduced && !openingDone) root.classList.add('intro')
    const called = { reveal: false }
    const revealWords = () => {
      if (called.reveal) return
      called.reveal = true
      reveal.current?.()
    }
    if (!hero || !heroStage || !copy || !preg || !lane || !stage || !ring || !logo) {
      showNavLogo()
      revealWords()
      return
    }
    const lctx = lane.getContext('2d')
    if (!lctx) {
      showNavLogo()
      revealWords()
      return
    }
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

    // the logo on its way up to the bar: the same picture as the bar's, laid over the page
    const glide = new Image()
    glide.alt = ''
    glide.setAttribute('aria-hidden', 'true')
    glide.decoding = 'async'
    glide.style.cssText = 'position:fixed;left:0;top:0;z-index:60;pointer-events:none;display:none;max-width:none'
    let glideReady = false
    glide.onload = () => {
      glide
        .decode()
        .catch(() => {})
        .then(() => {
          glideReady = true
        })
    }
    glide.src = navLogo instanceof HTMLImageElement ? navLogo.currentSrc || navLogo.src : '/img/medwell-logo.svg'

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
      setOpacity(logo, 0)
      ringMask(HIDE_RING, NO_FACE)
    } else {
      showNavLogo()
      revealWords()
    }

    // ---------- state ----------
    let b: Built | null = null
    let introForm: ImageForm | null = null
    let introStrokes: { key: string; s: Strokes } | null = null
    let logoForm: ImageForm | null = null
    let logoStrokes: { key: string; s: Strokes } | null = null
    let ringForm: Formation | null = null
    let ringSrcU = 0
    // the hero
    let phase: Phase = reduced ? 'cycle' : 'wait'
    let waitT = 0
    let introK = 0 // the logo being embroidered
    let swapT = 0
    let glideT = 0
    let penDone = reduced
    let penAt = 0 // how far past the line's start (J) the pen is: negative while on the mark
    let revealedAt = reduced ? 0 : -1
    let beyond = 0 // past the line's end, how far down the margin the thread has been drawn
    // how far the stages are laid (0..number of stages), and where the visitor's scrolling is taking it
    let prog = reduced ? STAGES.length : 0
    let progT = prog
    // the wheel turned at the top while the logo was still forming: the opening hurries along
    let hurry = 1
    // when the page last left the very top: arriving there with the scroll still running must not
    // take the stages back
    let awayAt = -1e9
    // taking stages back waits for a pause in the wheel at the top, so a fast scroll's momentum
    // carrying on there does not unmake them
    let rewindArmed = true
    let lastSteer = 0
    let builtProg = -1 // the progress A's curve was last built with
    let sentProg = -1
    let blurAmt = 0
    let prevExtra = 0
    let blurDrawn = 0 // the blur the hero's thread was last drawn with
    let ringK = reduced ? 1 : 0
    let logoK = reduced ? 1 : 0
    let ringUnravel = 0
    let logoUnravel = 0
    let snap = true
    let laneFull = true
    let laneDirty: [number, number, number, number] | null = null
    const capNow = captions.map(() => -1)
    const picNow = pictures.map(() => -1)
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


    /** the logo the opening embroiders: its stitches laid in step with the thread being used up,
     *  along the mark as it was drawn, then the words, left to right */
    const prepareIntro = (lb: Box, cI: Curve, sMarkEnd: number) => {
      dropCanvases(introForm)
      introForm = null
      if (!logoImg.complete || !logoImg.naturalWidth) return
      const w = Math.round(lb.width)
      const h = Math.round(lb.height)
      if (w < 40 || h < 12) return
      const key = `${w}x${h}`
      if (introStrokes?.key !== key) {
        const data = readPixels(w, h, (ctx) => ctx.drawImage(logoImg, 0, 0, w, h))
        if (!data) return
        // the mark as it was drawn, in the box's own pixels, with how far along it each point is
        const marks: number[] = []
        for (let s = 0; s <= sMarkEnd; s += 2.5) {
          const [x, y] = frameAt(cI, s)
          marks.push(x - lb.left, y - lb.top, s / sMarkEnd)
        }
        const markR = (MARK_RIGHT + 0.03) / LOGO_W
        const wordsL = WORDS_LEFT / LOGO_W
        introStrokes = {
          key,
          s: stitchStrokes(data, {
            spacing: Math.max(1.5, w / 440),
            angle: -1.05,
            maxLen: Math.max(8, w / 50),
            start: [0.1444, 0.9],
            seed: 29,
            // a stitch of the mark lands as the thread's end reaches it (its fibre leaving that end
            // a moment before); the words follow, left to right
            order: (u, v) => {
              const at = (kLand: number) => clamp01((kLand - INTRO_FLIGHT) / (1 - INTRO_FLIGHT))
              if (u < markR) {
                const x = u * lb.width
                const y = v * lb.height
                let best = Infinity
                let f = 0
                for (let i = 0; i < marks.length; i += 3) {
                  const dd = (marks[i] - x) ** 2 + (marks[i + 1] - y) ** 2
                  if (dd < best) {
                    best = dd
                    f = marks[i + 2]
                  }
                }
                return at(0.6 * f + 0.012)
              }
              return at(0.62 + 0.38 * clamp01((u - wordsL) / (1 - wordsL)))
            },
          }),
        }
      }
      introForm = makeForm(lb, introStrokes.s, { flight: INTRO_FLIGHT, landed: 0.9, width: 0.7, bend: 0.6, sag: 0.06, streak: 26, texture: true }, (ctx) =>
        ctx.drawImage(logoImg, 0, 0, lb.width, lb.height),
      )
    }
    /** how far the logo's making has used the thread up: along the mark, then down to the line */
    const sigmaOf = (h: HeroRoute, k: number) =>
      k <= 0.6 ? (k / 0.6) * h.sMarkEnd : h.sMarkEnd + ((k - 0.6) / 0.4) * (h.sJ - h.sMarkEnd)
    const kOfSigma = (h: HeroRoute, s: number) =>
      s <= h.sMarkEnd ? (0.6 * s) / Math.max(1, h.sMarkEnd) : 0.6 + (0.4 * (s - h.sMarkEnd)) / Math.max(1, h.sJ - h.sMarkEnd)

    /** A's curve for the hero as it is: the opening's route, or the line with the shape it is taking */
    const heroCurve = (h: HeroRoute, onLine: boolean, p: number) => {
      const tail = h.line.length - h.iEnd
      if (!onLine && h.logo) {
        const c = buildCurve(h.intro)
        return { c, offset: 0, from: 0, j0: h.sJ, bandEnd: c.knots[h.intro.length - tail], front: -1, box: null }
      }
      const { pts, front, box } = reduced ? { pts: allFigures(h), front: -1, box: null } : linePoints(h, p)
      const c = buildCurve(pts)
      return { c, offset: h.offset, from: c.knots[2], j0: c.knots[Math.min(c.knots.length - 1, h.jTurn + 2)], bandEnd: c.knots[pts.length - tail], front: front >= 0 ? c.knots[front] : -1, box }
    }
    let look = { d: 5.4, pitch: 5.4 * 3.1, hairEvery: 7 }
    /** (re)builds A for the hero's present state, keeping the thread's ends where they are */
    const setHeroThread = (bb: Built) => {
      const h = bb.hero
      const onLine = phase === 'glide' || phase === 'cycle' || !h.logo
      const p = phase === 'cycle' && penDone ? prog : 0
      const hc = heroCurve(h, onLine, p)
      bb.A = { c: hc.c, t: new FibreThread(hc.c, { ...look, seed: 7, offset: hc.offset }), shown: 0, drawn: bb.A?.drawn ?? -1 }
      bb.sBandEnd = hc.bandEnd
      bb.sFront = hc.front
      bb.figBox = hc.box
      bb.aExtra = hc.c.length - bb.lineLen
      if (onLine) bb.aFrom = hc.from
      bb.aJ = hc.j0
      const j = hc.j0
      bb.A.shown = phase === 'wait' ? 0 : penDone ? Math.min(hc.c.length, hc.bandEnd + beyond) : Math.max(0, j + penAt)
      builtProg = p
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
      const pad = W >= 768 ? 48 : 24
      const g = Math.round(Math.max(0, (W - 1400) / 2) + pad * 0.42)
      const L = g
      const R = W - g
      const gx = (s: Side) => (s === 'L' ? L : R)
      // a cord, not a sewing thread: thick enough to read its three plies and their long twist
      const d = mobile ? 4 : 5.4
      look = { d, pitch: d * 3.1, hairEvery: 7 }
      const navBottom = 76
      const pregBox = docBox(preg)
      const pregTop = pregBox.top
      const pregBottom = pregTop + pregBox.height

      // ======== the hero: the logo, the line at the foot of the screen, the shapes on it ========
      const cb = docBox(copy)
      const sb = docBox(heroStage)
      // the line, with room under it for the captions; a thread laid by hand is never quite straight
      const bandY = Math.round(sb.top + sb.height - (mobile ? 54 : 60))
      const lineY = (x: number) => bandY + 2.4 * Math.sin(x / 187 + 1.3) + 1.1 * Math.sin(x / 61 + 0.4)
      const rc = mobile ? 18 : 28 // the turn down the margin, at the line's end
      const xC = R - rc

      // the logo, formed large in the middle of the line, standing on it, clear of the words
      let lbox: Box | null = null
      if (!reduced) {
        const hl = Math.floor(
          Math.min(mobile ? 92 : 190, (R - L - 16) / LOGO_W, bandY - 18 - (navBottom + 24), bandY - 18 - (cb.top + cb.height) - 16),
        )
        if (hl >= (mobile ? 56 : 60)) lbox = { left: Math.round((L + R - hl * LOGO_W) / 2), top: bandY - 18 - hl, width: hl * LOGO_W, height: hl }
      }
      // the opening: in from the margin along the line, up into the mark, round it, then down
      // between the mark and the words, and onto the line again
      const head: Pt[] = []
      let nMark = 0
      const xS = L + 4
      let xJ = xS
      const special: number[] = [] // the line's points the opening leaves and rejoins it by
      const line: Pt[] = []
      if (lbox) {
        const hl = lbox.height
        const mx = lbox.left + MARK_X * hl
        const my = lbox.top + MARK_Y * hl
        const mh = MARK_H * hl
        const mark: Pt[] = markLine().map(([u, v]) => [mx + u * mh, my + v * mh])
        const xLead = Math.round(Math.min(...mark.map((q) => q[0])) - (mobile ? 26 : 46))
        const lead: Pt = [xLead, lineY(xLead)]
        head.push(lead, ...hermite(lead, [1, 0], mark[0], unitPt(mark[0], mark[1]), 18, 0.55).slice(0, -1))
        head.push(...mark)
        nMark = head.length
        const [ex, ey] = mark[mark.length - 1]
        const xD = lbox.left + ((MARK_RIGHT + WORDS_LEFT) / 2) * hl
        const rr = Math.max(4, xD - ex)
        head.push(...arcPts(ex, ey + rr, rr, -Math.PI / 2, 0, 6).slice(1))
        const rj = mobile ? 10 : 14
        const yb = lineY(xD + rj)
        if (yb - rj > ey + rr + 30) head.push(...runPts([xD, ey + rr], [xD, yb - rj], 90), [xD, yb - rj])
        const turn = arcPts(xD + rj, yb - rj, rj, Math.PI, Math.PI / 2, 5).slice(1)
        head.push(...turn.slice(0, -1))
        xJ = Math.round(xD + rj + 12)
        special.push(xLead, xD + rj, xJ - 8, xJ)
      }
      line.push([xS, lineY(xS)])

      // the places the shapes stand: as many as there is room for, up to one for each stage
      const spanL = xS + (mobile ? 6 : 28)
      const spanR = xC - (mobile ? 6 : 16)
      const span = Math.max(0, spanR - spanL)
      // the words above: a shape beneath them stays below them, one beside them may stand taller
      let wordsR = cb.left
      for (const el of Array.from(copy.querySelectorAll<HTMLElement>('h1 em, h1 span:not(.block), p, a'))) {
        const x = docBox(el)
        if (x.width) wordsR = Math.max(wordsR, x.left + x.width)
      }
      const wordsB = cb.top + cb.height
      // the headline gives way to each milestone, so a loop may stand in its space: never too small to read
      const roomUnder = Math.max(bandY - wordsB - 28, mobile ? 70 : 110)
      const roomFree = bandY - navBottom - 40
      const Hf = mobile ? Math.max(170, Math.min(240, roomUnder)) : Math.min(400, Math.max(200, 0.46 * (bandY - navBottom)))
      const nSlots = STAGES.length // every stage stays, each in a place of its own
      const slotW = span / nSlots
      const slotOf = (i: number) => Math.floor((i * nSlots) / STAGES.length)
      // each stage's reach either side of its cord's foot, and its height above the line, in body heights
      const ext = STAGES.map((st) => {
        let x0 = Infinity
        let x1 = -Infinity
        let top = 0
        for (const a of [st.outline, st.cord])
          for (let i = 0; i < a.length; i += 2) {
            x0 = Math.min(x0, a[i])
            x1 = Math.max(x1, a[i])
            top = Math.max(top, -a[i + 1])
          }
        return [x0 / 1000, x1 / 1000, top / 1000]
      })
      // each stage's size (its body's height): as tall as its place and the room above the line
      // allow (beside the words a shape may stand taller than beneath them), and each a little
      // smaller than the next, so that the four still grow wherever room is short
      const placeX = (i: number) => spanL + slotW * (slotOf(i) + 0.5)
      const sizes = STAGES.map((st, i) => {
        const h = Math.min((Hf * st.scale) / ext[i][2], (slotW - (mobile ? 3 : 14)) / (ext[i][1] - ext[i][0]))
        const left = placeX(i) - ((ext[i][1] - ext[i][0]) / 2) * h
        return Math.min(h, (left > wordsR + 28 ? roomFree : roomUnder) / ext[i][2])
      })
      for (let i = sizes.length - 2; i >= 0; i--)
        if (sizes[i + 1] >= 16) sizes[i] = Math.min(sizes[i], (0.94 * sizes[i + 1] * ext[i + 1][2]) / ext[i][2])
      // each shape's point on the line, its cord's foot, so that it stands centred in its place
      // (shapes that share a place take turns there, each from its own point)
      const anchorX: number[] = []
      STAGES.forEach((_, i) => {
        let a = Math.round(placeX(i) - ((ext[i][0] + ext[i][1]) / 2) * sizes[i])
        for (const o of anchorX) if (Math.abs(a - o) < 14) a = o // too close to have points of their own
        // never on a point the opening joins the line by
        for (const q of special) if (Math.abs(a - q) < 14) a = Math.round(q + (a < q ? -14 : 14))
        anchorX.push(a)
      })
      const feet = [...new Set(anchorX)]
      // the line itself: even points, and three close together at each foot (so a cord's strands
      // leave and rejoin it without moving what lies before)
      const xs: number[] = []
      for (let x = xS + 48; x < xC - 24; x += 64) if (feet.every((a) => Math.abs(x - a) > 22) && special.every((q) => Math.abs(x - q) > 10)) xs.push(x)
      for (const a of feet) xs.push(a - 6, a, a + 6)
      xs.push(...special)
      xs.sort((p, q) => p - q)
      const atIdx = new Map<number, number>()
      const spIdx: number[] = []
      for (const x of xs) {
        if (x <= xS + 4 || x >= xC - 4) continue
        line.push([x, lineY(x)])
        if (feet.includes(x)) atIdx.set(x, line.length - 1)
        const k = special.indexOf(x)
        if (k >= 0) spIdx[k] = line.length - 1
      }
      const jLead = lbox ? spIdx[0] : 0
      const jTurn = lbox ? spIdx[1] : 0
      line.push([xC, lineY(xC)])
      const iEnd = line.length - 1
      const yTurn = lineY(xC) + rc
      line.push(...arcPts(xC, yTurn, rc, -Math.PI / 2, 0, 6).slice(1))
      // through the photograph's section, down the margin; where the page has risen over it, the
      // cord ties a loop knot: a promise, made before the weeks begin
      // section two's chapter signs are this same rope: it swings in from the margin, draws each
      // sign, and swings back out to the margin below them
      let yOut = yTurn
      const cp = (window as unknown as { __medwellChapter?: { pts: Pt[] } }).__medwellChapter
      if (cp && cp.pts.length > 2 && cp.pts[0][1] > yTurn + 320 && cp.pts[cp.pts.length - 1][1] < pregTop - 300) {
        const [ax, ay] = cp.pts[0]
        const [zx, zy] = cp.pts[cp.pts.length - 1]
        line.push(...runPts([R, yTurn], [R, ay - 190], 200), [R, ay - 190])
        line.push([R - 14, ay - 120], [R - 70, ay - 78], [ax + 180, ay - 64], [ax + 40, ay - 44], [ax + 4, ay - 14])
        line.push(...cp.pts)
        line.push([zx, zy + 60], [zx + 40, zy + 130], [(zx + R) / 2, zy + 190], [R - 12, zy + 250], [R, zy + 320])
        yOut = zy + 320
      }
      const kY = pregTop - H * 0.62
      if (kY > yOut + 160) {
        line.push(...runPts([R, yOut], [R, kY], 200), [R, kY])
        line.push(...loopKnot(R, kY, -1, mobile ? 14 : 21, mobile ? 30 : 46).slice(1))
        const after = line[line.length - 1]
        line.push(...runPts(after, [R, pregTop + 24], 200), [R, pregTop + 24])
      } else line.push(...runPts([R, yOut], [R, pregTop + 24], 200), [R, pregTop + 24])

      // the shapes, each placed on its point of the line, turned with it
      const figures: (Figure | null)[] = STAGES.map((st, i) => {
        const ax = anchorX[i]
        const at = atIdx.get(ax)
        if (at === undefined) return null
        const h = Math.min(sizes[i], (ax - xS - (mobile ? 2 : 14)) / Math.max(0.01, -ext[i][0]), (xC - 4 - ax) / Math.max(0.01, ext[i][1]))
        if (!(h >= (mobile ? 16 : 40))) return null
        const ay = lineY(ax)
        const th = Math.atan2(lineY(ax + 6) - lineY(ax - 6), 12)
        const ca = Math.cos(th)
        const sa = Math.sin(th)
        const k = h / 1000
        const place = (u: number, v: number): Pt => [ax + (u * ca - v * sa) * k, ay + (u * sa + v * ca) * k]
        const pts: Pt[] = []
        for (let q = 0; q < st.outline.length; q += 2) pts.push(place(st.outline[q], st.outline[q + 1]))
        // the cord: its centre line, finer (for the twist), and its two strands about it, apart at
        // its feet, crossing as they climb, and meeting at the navel
        const raw: Pt[] = []
        for (let q = 0; q < st.cord.length; q += 2) raw.push(place(st.cord[q], st.cord[q + 1]))
        const nm = Math.max(24, st.twists * 8 + 8)
        const mid = evenPts(raw, nm)
        mid[0] = [ax, ay]
        mid[nm - 1] = pts[0]
        const foot = (line[at + 1][0] - line[at - 1][0]) / 2
        const reach = d * 0.85
        const up: Pt[] = []
        const down: Pt[] = []
        for (let j = 0; j < nm; j++) {
          const t = j / (nm - 1)
          const tg = unitPt(mid[Math.max(0, j - 1)], mid[Math.min(nm - 1, j + 1)])
          const amp = (foot + (reach - foot) * smooth(0, 0.12, t)) * clamp01((1 - t) / 0.12)
          const w = amp * Math.cos(Math.PI * st.twists * t)
          // to the right of the cord as it climbs (at its foot, along the line)
          up.push([mid[j][0] + tg[1] * w, mid[j][1] - tg[0] * w])
          down.push([mid[j][0] - tg[1] * w, mid[j][1] + tg[0] * w])
        }
        up[0] = line[at - 1]
        down[0] = line[at + 1]
        let cordLen = 0
        for (let j = 1; j < nm; j++) cordLen += Math.hypot(mid[j][0] - mid[j - 1][0], mid[j][1] - mid[j - 1][1])
        let bodyLen = 0
        let x0 = Infinity
        let x1 = -Infinity
        let y0 = Infinity
        pts.forEach((q, j) => {
          const r = pts[(j + 1) % pts.length]
          bodyLen += Math.hypot(r[0] - q[0], r[1] - q[1])
          x0 = Math.min(x0, q[0])
          x1 = Math.max(x1, q[0])
          y0 = Math.min(y0, q[1])
        })
        const cx = (x0 + x1) / 2
        for (const q of mid) {
          x0 = Math.min(x0, q[0])
          x1 = Math.max(x1, q[0])
        }
        const [iu, iv, iw, ih] = st.img
        const i0 = place(iu, iv)
        return {
          stage: i,
          img: { left: i0[0], top: i0[1], width: iw * k, height: ih * k },
          mid,
          up,
          down,
          pts,
          climb: Math.min(0.42, Math.max(0.2, (2 * cordLen) / (2 * cordLen + bodyLen))),
          capR: d * 0.9,
          at,
          slot: slotOf(i),
          box: { left: x0, top: y0, width: x1 - x0, height: ay - y0 },
          cx,
        }
      })

      const intro = head.concat(line.slice(jTurn))
      const cI = lbox ? buildCurve(intro) : null
      const sMarkEnd = cI ? cI.knots[nMark - 1] : 0
      const sJ = cI ? cI.knots[head.length + 2] : 0
      const cLine = buildCurve(line)
      const regionTop = Math.min(lbox ? lbox.top : Infinity, sb.top, ...figures.map((f) => (f ? f.box.top : Infinity))) - 80
      const hr: HeroRoute = {
        logo: lbox,
        intro,
        sMarkEnd,
        sJ,
        line,
        iEnd,
        // the line's texture continues the opening's, from the point where they meet
        offset: cI ? sJ - cLine.knots[jTurn + 2] : 0,
        jTurn,
        lead: lbox ? line.slice(0, jLead + 1) : null,
        figures,
        bandY,
        region: { left: 0, top: regionTop, width: W, height: bandY + 90 - regionTop },
        stageBox: sb,
      }
      if (lbox && cI) prepareIntro(lbox, cI, sMarkEnd)
      else {
        dropCanvases(introForm)
        introForm = null
      }
      // the captions, under the shapes
      captions.forEach((el, i) => {
        const f = figures[i]
        capNow[i] = -1
        if (!f) return setCaption(el, i, 0)
        el.style.left = `${(f.cx - sb.left).toFixed(1)}px`
        el.style.top = `${(bandY + 12 - sb.top).toFixed(1)}px`
      })
      pictures.forEach((el, i) => {
        const f = figures[i]
        picNow[i] = -1
        if (!f) return setPicture(el, i, 0)
        el.style.left = `${(f.img.left - sb.left).toFixed(1)}px`
        el.style.top = `${(f.img.top - sb.top).toFixed(1)}px`
        el.style.width = `${f.img.width.toFixed(1)}px`
        el.style.height = `${f.img.height.toFixed(1)}px`
      })

      // the hero's thread leaves the line down the right-hand margin
      const exitSide = 'R' as Side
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
      // the lane draws in the pinned view's own coordinates: the page margins, moved into them, so the
      // rope runs on from the piece above (and into the one below) without a step at either edge
      const lx = docBox(pinned).left
      const side1 = gx(exitSide) - lx
      const [e1x, e1y] = onBand(thStart)
      // straight down the margin first, as the rope above arrives: no bulge at the seam
      const yStraight = Math.max(60, (e1y - 70) * 0.5)
      const sp: Pt[] = [[side1, -24], ...runPts([side1, -24], [side1, yStraight], 40), [side1, yStraight]]
      if (Math.abs(e1x - side1) > 40) sp.push([side1 + (e1x - side1) * 0.55, e1y - 64], [e1x, e1y - 24])
      sp.push([e1x, e1y])
      // along the lower edge of the band's front, as the weeks turn
      for (let i = 1; i <= 48; i++) sp.push(onBand(thStart + ((thEnd - thStart) * i) / 48))
      const [e2x, e2y] = onBand(thEnd)
      const other: Side = exitSide === 'L' ? 'R' : 'L'
      const side2 = gx(other) - lx
      const dir2 = other === 'R' ? 1 : -1
      // the band leaves its far end heading up: the thread lifts off it, then falls to the margin
      if (Math.abs(side2 - e2x) > 40)
        sp.push([e2x + dir2 * 6, e2y - 12], [e2x + dir2 * Math.min(30, Math.abs(side2 - e2x) * 0.3), e2y - 14], [e2x + (side2 - e2x) * 0.7, e2y + 8])
      const yLeave = e2y + (laneH - e2y) * 0.45
      // and straight down the margin again at the bottom, into the piece below
      sp.push([side2, yLeave], ...runPts([side2, yLeave], [side2, laneH + 24], 40), [side2, laneH + 24])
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
        // every card the cord passes through on one line: an eyelet over each, all four tied in
        // one run (a clinic where every need is connected). Only when the cards stand in a row
        const eyelets = () => {
          const lis = Array.from(cards.children) as HTMLElement[]
          const boxes = lis.map(docBox)
          const inRow = boxes.length > 1 && boxes.every((bx) => Math.abs(bx.top - boxes[0].top) < 4)
          if (!inRow) return down(cardsTop)
          const y = cardsTop - 26
          const dir = side === 'R' ? -1 : 1
          const order = dir > 0 ? boxes : [...boxes].reverse()
          down(y - 60)
          ptsB.push([gx(side) + dir * 20, y - 14], [gx(side) + dir * 46, y])
          for (const bx of order) {
            const cx = bx.left + bx.width / 2
            ptsB.push([cx - dir * 40, y + 1])
            // a small loop dipping onto the card's top edge, as through an eyelet
            for (let i = 1; i <= 14; i++) {
              const t = (i / 14) * Math.PI * 2
              ptsB.push([cx - dir * 40 + dir * (40 * (i / 14)) + dir * 11 * Math.sin(t), y + 13 * (1 - Math.cos(t)) * 0.5 + 9 * Math.sin(t / 2)])
            }
            ptsB.push([cx + dir * 40, y + 1])
          }
          side = dir > 0 ? 'R' : 'L'
          ptsB.push([gx(side) - dir * 46, y + 2], [gx(side) - dir * 12, y + 22], [gx(side), y + 70])
        }
        down(uy - r2 - 40)
        if (side === 'L') {
          ptsB.push([L, uy - r2], ...arcPts(L + r2, uy - r2, r2, Math.PI, Math.PI / 2, 5).slice(1))
          const x0 = L + r2
          for (let x = x0 + 50; x < xb - 20; x += 50) ptsB.push([x, uy + Math.sin(x * 0.045) * 0.7 + (x - x0) * 0.012])
          ptsB.push([xb, uy + (xb - x0) * 0.012 + 1])
          const yb = last()[1]
          ptsB.push([xb + 70, yb + 10], [(xb + R) / 2, yb + (cardsTop - yb) * 0.45], [R - 34, cardsTop - 40], [R, cardsTop - 4])
          side = 'R'
          eyelets()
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
          eyelets()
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
        // a heart drawn round the rating: the trust of the women who wrote these
        const heart = heartAround(bb, mobile ? 8 : 12)
        ptsB.push([heart[0][0] + (side === 'R' ? 30 : -30), heart[0][1] - 40], ...heart)
        ptsB.push([gx(side) + (side === 'R' ? -8 : 8), bcy + ry + 50], [gx(side), bcy + ry + 120])
      }
      // our care: the cards hang on the thread. Row by row it runs along just above them, crossing
      // the page from one margin to the other, and loops once through the ring on each card's top
      const careList = care?.querySelector<HTMLElement>('ul')
      if (careList) {
        const boxes = (Array.from(careList.children) as HTMLElement[]).map(docBox)
        const rows: Box[][] = []
        for (const bx of boxes) {
          const row = rows.find((r) => Math.abs(r[0].top - bx.top) < 8)
          if (row) row.push(bx)
          else rows.push([bx])
        }
        for (const row of rows) {
          row.sort((a, c) => a.left - c.left)
          const y = row[0].top - (mobile ? 30 : 44)
          const dir = side === 'R' ? -1 : 1
          const order = dir > 0 ? row : [...row].reverse()
          down(y - 90)
          ptsB.push([gx(side) + dir * 16, y - 30], [gx(side) + dir * 60, y - 4])
          for (const bx of order) {
            const cx = bx.left + bx.width / 2
            const ringY = bx.top
            const span = Math.min(70, bx.width * 0.3)
            // the cord sags a little toward each card, drops through its ring and ties off
            // a small, tight hitch: down to the card's ring, once round it, and back up to the line
            const kr = mobile ? 5 : 6.5
            ptsB.push([cx - dir * span, y + 4], [cx - dir * (kr + 10), ringY - 22], [cx - dir * kr * 0.9, ringY - kr - 3])
            for (let i = 0; i <= 18; i++) {
              const t = -Math.PI / 2 - dir * (Math.PI * 0.15) + dir * ((i / 18) * Math.PI * 2.3)
              ptsB.push([cx + kr * Math.cos(t), ringY + kr * Math.sin(t)])
            }
            ptsB.push([cx + dir * (kr + 10), ringY - 22], [cx + dir * span, y + 4])
          }
          side = dir > 0 ? 'R' : 'L'
          ptsB.push([gx(side) - dir * 60, y - 2], [gx(side) - dir * 14, y + 30], [gx(side), y + 90])
        }
        down(docBox(care as HTMLElement).top + docBox(care as HTMLElement).height - 40)
      }
      // booking: a bow tied after "Let's begin." (everything is ready), then down beside the photograph
      const begin = booking?.closest('section')?.querySelector<HTMLElement>('h2 em')
      let bowTied = false
      if (begin && booking && !mobile) {
        const eb = docBox(begin)
        const pb = docBox(booking)
        const bx = eb.left + eb.width + 90
        const by = eb.top + eb.height * 0.55
        // only in the open gap between the words and the photograph, never across either
        if (bx + 60 < pb.left && side === 'R') {
          const yOver = pb.top - 40
          down(yOver - 60)
          ptsB.push([R - 30, yOver], ...runPts([R - 30, yOver], [bx + 30, yOver], 120), [bx + 30, yOver])
          ptsB.push([bx + 8, yOver + 40], ...runPts([bx + 4, yOver + 60], [bx, by - 40], 100), [bx, by - 32])
          ptsB.push(...bowAt(bx, by, 40, 28, 1))
          // the tail runs on down the gap, then under the photograph back to the margin
          const yLow = pb.top + pb.height + 50
          const t = ptsB[ptsB.length - 1]
          ptsB.push(...runPts(t, [t[0] + 10, yLow - 40], 120), [t[0] + 10, yLow - 40], [(t[0] + R) / 2, yLow], [R - 20, yLow + 20], [R, yLow + 90])
          bowTied = true
        }
      }
      if (booking && !bowTied) {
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
      const S = piece(cS, 31, b?.S)
      const B = piece(cB, 19, b?.B)
      /** the way in, textured as the line it is the start of, so that nothing changes when the
       *  line takes it over */
      const leadPiece = (hr: HeroRoute): Piece => {
        const c = buildCurve(hr.lead as Pt[])
        return { c, t: new FibreThread(c, { ...look, seed: 7, offset: hr.offset }), shown: b?.Lp ? Math.min(b.Lp.shown, c.length) : 0, drawn: -1 }
      }
      prepareLogo(lb)

      // ======== page tiles: canvases in the page, each only as wide as what it holds ========
      const logoRegion: Box = { left: lb.left - 60, top: lb.top - 180, width: lb.width + 120, height: lb.height + 330 }
      const tiles: Tile[] = []
      // a tile's left edge sits on a whole device pixel (a multiple of 4 px does at any common
      // zoom); its right edge stops at the screen's, or the page would scroll sideways
      const maxX = W
      for (let y0 = 0; y0 < docH; y0 += BAND) {
        const y1 = Math.min(docH, y0 + BAND)
        let lo = Infinity
        let hi = -Infinity
        for (const c of [cLine, cB])
          for (let i = 0; i < c.n; i += 2)
            if (c.y[i] > y0 - 50 && c.y[i] < y1 + 50) {
              lo = Math.min(lo, c.x[i])
              hi = Math.max(hi, c.x[i])
            }
        for (const r of [hr.region, logoRegion])
          if (r.top < y1 && r.top + r.height > y0) {
            lo = Math.min(lo, r.left)
            hi = Math.max(hi, r.left + r.width)
          }
        if (lo > hi) continue
        const x0 = Math.max(0, Math.floor((lo - 50) / 4) * 4)
        const x1 = Math.min(maxX, Math.ceil((hi + 50) / 4) * 4)
        if (x1 > x0) tiles.push({ x0, y0, x1, y1, cv: null, ctx: null, dirty: null })
      }

      const nb: Built = {
        W,
        H,
        docH,
        A: b?.A as Piece,
        S,
        B,
        hero: hr,
        aFrom: 0,
        sBandEnd: 0,
        sFront: -1,
        figBox: null,
        aExtra: 0,
        aJ: 0,
        Lp: hr.lead ? leadPiece(hr) : null,
        lineLen: cLine.length,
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
        logoRegion,
      }
      if (phase === 'intro' && b) nb.aFrom = sigmaOf(hr, introK)
      setHeroThread(nb)
      nb.A.drawn = -1
      b = nb
      snap = true
      laneFull = true
      if (reduced) {
        nb.A.shown = nb.A.c.length
        S.shown = cS.length
        B.shown = cB.length
        captions.forEach((el, i) => setCaption(el, i, figures[i] ? 1 : 0))
        pictures.forEach((el, i) => setPicture(el, i, figures[i] ? 1 : 0))
        paint()
        paintLane()
      }
    }

    /** a shape's caption, faded in (o: 0..1) as the shape is held */
    const setCaption = (el: HTMLElement, i: number, o: number) => {
      if (Math.abs(o - capNow[i]) < 0.004 && (o > 0 || capNow[i] === 0)) return
      capNow[i] = o
      el.style.opacity = o >= 0.999 ? '1' : o.toFixed(3)
      el.style.visibility = o <= 0.001 ? 'hidden' : 'visible'
      el.style.transform = `translateX(-50%) translateY(${((1 - o) * 6).toFixed(2)}px)`
    }

    /** a stage's picture, faded in (o: 0..1) inside its outline once the outline is laid */
    const setPicture = (el: HTMLElement, i: number, o: number) => {
      if (Math.abs(o - picNow[i]) < 0.004 && (o > 0 || picNow[i] === 0)) return
      picNow[i] = o
      el.style.opacity = o >= 0.999 ? '1' : o.toFixed(3)
      el.style.visibility = o <= 0.001 ? 'hidden' : 'visible'
      el.style.transform = `scale(${(0.96 + 0.04 * o).toFixed(4)})`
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


    /** a fibre source at a point of a piece: its start end (dir -1) or its tip (1) */
    const endOf = (p: Piece, s: number): Source => {
      const [x, y, nx, ny] = frameAt(p.c, s)
      return { x, y, nx, ny }
    }
    let aLoose = 0 // how loose the hero thread's start is while its fibres leave it

    const paint = () => {
      const bb = b
      if (!bb) return
      const sy = window.scrollY
      const near0 = sy - bb.H * 0.8
      const near1 = sy + bb.H * 1.8
      const h = bb.hero
      const introOn = !!introForm && !!h.logo && phase === 'intro' && introK > 0
      const introBox: Box | null = h.logo
        ? { left: h.logo.left - 60, top: h.logo.top - 60, width: h.logo.width + 120, height: bb.hero.bandY - h.logo.top + 120 }
        : null
      const logoOn = !!logoForm && logoK > 0 && logoK < 1
      const blur = bb.sFront >= 0 && blurAmt > 0.01 ? { from: bb.sFront, amount: blurAmt } : undefined
      let introComposed = false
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
          const introHere = introOn && !!introBox && hits(introBox)
          const logoHere = logoOn && hits(bb.logoRegion)
          // the objects being made, under the thread
          if (introHere && introForm) {
            if (!introComposed) compose(introForm, introK)
            introComposed = true
            drawObject(ctx, introForm)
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
            bb.A.t.draw(ctx, bb.A.shown, { clip, freeStart: true, from: bb.aFrom, fromUnravel: aLoose, blur })
            if (bb.Lp && (phase === 'wait' || phase === 'intro') && bb.Lp.shown > 0) bb.Lp.t.draw(ctx, bb.Lp.shown, { clip })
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
          // and the fibres leaving it
          if (introHere && introForm) drawFibres(ctx, introForm, introK, endOf(bb.A, bb.aFrom))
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


    // ---------- the hero's opening, and its hand-over ----------
    const hideGlide = () => {
      glide.style.display = 'none'
      glide.remove()
    }
    /** the logo on its way from where it was made (e 0) to the bar's (e 1) */
    const placeGlide = (bb: Built, e: number) => {
      const lb = bb.hero.logo
      if (!lb) return
      const l0 = lb.left - window.scrollX
      const t0 = lb.top - window.scrollY
      const h0 = lb.height
      const r = navLogo?.getBoundingClientRect()
      const ok = !!r && r.height > 0
      const l1 = ok ? r.left : l0
      const t1 = ok ? r.top : t0
      const h1 = ok ? r.height : h0
      // its size changes evenly to the eye (by ratio); its left edge keeps to the page's margin
      const hh = Math.exp(Math.log(h0) + (Math.log(h1) - Math.log(h0)) * e)
      const cy = t0 + h0 / 2 + (t1 + h1 / 2 - t0 - h0 / 2) * e
      const s = glide.style
      s.width = `${(hh * LOGO_W).toFixed(2)}px`
      s.height = `${hh.toFixed(2)}px`
      s.left = `${(l0 + (l1 - l0) * e).toFixed(2)}px`
      s.top = `${(cy - hh / 2).toFixed(2)}px`
    }
    /** the logo is made: the bar's own picture takes its place, exactly, and rises to the bar,
     *  and the thread now begins where the logo's making left it */
    const startGlide = (bb: Built) => {
      phase = 'glide'
      glideT = 0
      aLoose = 0
      dropCanvases(introForm)
      setHeroThread(bb)
      placeGlide(bb, 0)
      glide.style.display = 'block'
      if (!glide.isConnected) document.body.append(glide)
    }
    /** no opening (the page was opened part-way down, or something it needs never came): the logo
     *  is in the bar, the words are in, and the thread is on the line, drawn now or at once */
    const skipOpening = (bb: Built, now: number, draw: boolean) => {
      openingOver()
      hideGlide()
      revealWords()
      if (revealedAt < 0) revealedAt = now - (draw ? 0 : 3000)
      dropCanvases(introForm)
      aLoose = 0
      phase = 'cycle'
      penDone = !draw
      penAt = 0
      beyond = 0
      setHeroThread(bb)
      if (!draw) {
        const head = window.scrollY + bb.H * HEAD
        beyond = Math.max(0, lengthAtY(bb.A.c, head) - bb.sBandEnd)
        bb.A.shown = Math.min(bb.A.c.length, bb.sBandEnd + beyond)
      }
    }

    // ---------- every frame ----------
    let raf = 0
    let last = performance.now()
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

      // ---- the hero: the opening (in its own time), then the shapes along the line
      const h = bb.hero
      let heroDirty = false
      // the visitor has scrolled on (or is turning the wheel at the top): finish quickly
      const rush = sy > 0.3 * H ? 5 : hurry
      if (phase === 'wait') {
        waitT += dt
        // the type is in, and the logo's picture is ready (if it never comes, then without it)
        if (readyAt.current && (introForm || !h.logo || waitT > 3)) {
          if (sy > 0.6 * H) skipOpening(bb, now, false)
          else if (!introForm || !h.logo) skipOpening(bb, now, true)
          else {
            phase = 'intro'
            penAt = -h.sJ
            introK = 0
            swapT = 0
            setHeroThread(bb)
          }
          heroDirty = true
        }
      }
      // the pen: along the mark at a writer's pace, then on along the line, quicker
      // the way in from the margin comes first; then the pen goes up into the mark
      const lp = bb.Lp
      const leadDone = !lp || phase !== 'intro' || lp.shown >= lp.c.length - 0.05
      if (!leadDone && lp) {
        lp.shown = Math.min(lp.c.length, lp.shown + RUN * 0.8 * dt * rush)
        heroDirty = true
      }
      if (phase !== 'wait' && !penDone && leadDone) {
        const onIntro = phase === 'intro'
        const j = onIntro ? h.sJ : bb.aJ
        const fromStart = onIntro ? h.sJ + penAt : penAt
        let v = penAt < 0 ? PEN : PEN + (RUN - PEN) * smooth(0, 240, penAt)
        v = Math.min(v, Math.sqrt(2 * ACCEL * Math.max(0, fromStart) + 900), 30 + Math.sqrt(2 * ACCEL * Math.max(0, bb.sBandEnd - (j + penAt))))
        penAt += v * dt * rush
        if (j + penAt >= bb.sBandEnd - 0.05) {
          penAt = bb.sBandEnd - j
          penDone = true
          beyond = 0
        }
        bb.A.shown = Math.max(0, j + penAt)
        heroDirty = true
      }
      // the logo, embroidered by the thread's own end as it is used up
      if (phase === 'intro') {
        if (introForm) {
          if (h.sJ + penAt >= 0.42 * h.sMarkEnd) introK = Math.min(1, introK + (dt * rush) / LOGO_S)
          // never used up past what has been drawn
          introK = Math.min(introK, kOfSigma(h, Math.max(0, h.sJ + penAt - 60)))
        }
        bb.aFrom = sigmaOf(h, introK)
        aLoose = loosen(introK) * 0.8
        heroDirty = true
        if (introK >= 1) {
          swapT += dt * rush
          if (swapT > 0.3 && glideReady) startGlide(bb)
          else if (swapT > 2) skipOpening(bb, now, false)
        }
      }
      // up to the bar; the words come in as it arrives
      if (phase === 'glide') {
        glideT += dt * rush
        const gt = clamp01(glideT / GLIDE_S)
        placeGlide(bb, easeInOut(gt))
        if (gt >= 0.62) {
          revealWords()
          if (revealedAt < 0) revealedAt = now
        }
        if (gt >= 1) {
          openingOver()
          hideGlide()
          phase = 'cycle'
        }
      }
      // past the line's end, the thread follows the scroll down the margin
      if (penDone) {
        const target = Math.max(0, lengthAtY(bb.A.c, head) - bb.sBandEnd)
        let next = beyond + (target - beyond) * ease
        const lim = MAX_SPEED * dt
        if (snap) next = target
        else next = Math.max(beyond - lim, Math.min(beyond + lim, next))
        beyond = next
        bb.A.shown = Math.min(bb.A.c.length, bb.sBandEnd + beyond)
      }
      // the stages: laid as the visitor scrolls (see the input below), each one staying
      if (phase === 'cycle' && penDone) {
        const n = h.figures.length
        if (sy > 0.5 * H) progT = n // scrolled on past the hero: all of them are there
        prog = snap ? progT : prog + (progT - prog) * (1 - Math.exp(-dt * 7))
        if (Math.abs(progT - prog) < 0.0015) prog = progT
        // the hero shows the milestone being laid (its picture and words)
        if (prog !== sentProg) {
          sentProg = prog
          window.dispatchEvent(new CustomEvent('medwell:milestone', { detail: prog }))
        }
        if (Math.abs(prog - builtProg) > 1e-4) {
          setHeroThread(bb)
          heroDirty = true
        }
        // thread sliding along its path is a blur of its twist
        const v = Math.abs(bb.aExtra - prevExtra) / Math.max(dt, 1e-3)
        prevExtra = bb.aExtra
        const want = 0.85 * smooth(90, 420, v)
        blurAmt += (want - blurAmt) * (1 - Math.exp(-dt * 14))
        if (blurAmt < 0.005) blurAmt = 0
        if (Math.abs(blurAmt - blurDrawn) > 0.004) {
          blurDrawn = blurAmt
          heroDirty = true
        }
        captions.forEach((el, i) => setCaption(el, i, h.figures[i] ? smooth(FORM_PART, 1, prog - i) : 0))
        pictures.forEach((el, i) => setPicture(el, i, h.figures[i] ? smooth(FORM_PART - 0.04, 1, prog - i) : 0))
      }
      if (heroDirty) {
        const r = h.region
        markBox(r.left, r.top, r.left + r.width, r.top + r.height)
        // the thread that slides runs on down the margin, to its end
        if (bb.sFront >= 0 || blurAmt > 0 || phase === 'cycle') {
          const xr = h.line[h.line.length - 1][0]
          const tipY = frameAt(bb.A.c, bb.A.shown)[1]
          markBox(xr - DIRTY - 30, h.bandY, xr + DIRTY + 30, tipY + DIRTY)
        }
        bb.A.drawn = bb.A.shown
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
      if (logoK !== prevLogoK || (logoK > 0 && logoK < 1)) {
        const r = bb.logoRegion
        markBox(r.left, r.top, r.left + r.width, r.top + r.height)
        prevLogoK = logoK
      }
      paint()
      // an object not being made needs no canvases (it is either not begun, or on the page)
      if (phase !== 'intro') dropCanvases(introForm)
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
    ro.observe(copy)
    ro.observe(heroStage)
    // a phone's address bar showing or hiding changes only the height: the layout is in svh
    // units and does not move, so only the head line needs the new height
    const onResize = () => {
      if (b && document.documentElement.clientWidth === b.W) b.H = window.innerHeight
      else schedule()
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('medwell:chapter-path', schedule)
    /** the hero takes the scroll while it has stages to lay (or, at the very top, to take back) */
    const steer = (dy: number) => {
      if (!b || reduced || window.scrollY > 2) return false
      // the opening is still going: hold the page (so nothing is skipped) and hurry it on
      if (phase !== 'cycle' || !penDone) {
        if (dy <= 0) return false
        hurry = 4
        return true
      }
      const n = b.hero.figures.length
      if (dy > 0 ? progT >= n - 1e-3 : progT <= 1e-3) return false
      // just back at the top: the scroll that brought the visitor here does not unmake stages
      const now = performance.now()
      const gap = now - lastSteer
      lastSteer = now
      if (!rewindArmed && gap > 400 && now - awayAt > 400) rewindArmed = true
      if (dy < 0 && !rewindArmed) return false
      progT = Math.max(0, Math.min(n, progT + dy / STAGE_PX))
      return true
    }
    // a scrollable panel that keeps its own wheel (the font picker): leave its events alone
    const own = (e: Event) => !!(e.target as Element | null)?.closest?.('[data-lenis-prevent]')
    const onWheel = (e: WheelEvent) => {
      if (own(e)) return
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1)
      if (Math.abs(dy) < Math.abs(e.deltaX) || e.ctrlKey) return
      if (steer(Math.max(-140, Math.min(140, dy)))) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    let touchY = 0
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? 0
    }
    const onTouchMove = (e: TouchEvent) => {
      if (own(e)) return
      const y = e.touches[0]?.clientY ?? touchY
      if (steer((touchY - y) * 1.6) && e.cancelable) {
        e.preventDefault()
        e.stopPropagation()
      }
      touchY = y
    }
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return
      const dy = ['ArrowDown', 'PageDown', ' '].includes(e.key) ? 1 : ['ArrowUp', 'PageUp'].includes(e.key) ? -1 : 0
      if (dy && !e.shiftKey && steer(dy * STAGE_PX)) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    window.addEventListener('wheel', onWheel, { passive: false, capture: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false, capture: true })
    window.addEventListener('keydown', onKey, { capture: true })
    // without motion, the tiles near the screen are drawn as the page scrolls
    const onScroll = () => paint()
    if (reduced) window.addEventListener('scroll', onScroll, { passive: true })
    const onAway = () => {
      if (window.scrollY > 2) {
        awayAt = performance.now()
        rewindArmed = false
      }
    }
    window.addEventListener('scroll', onAway, { passive: true })
    document.fonts?.ready.then(schedule)
    logoImg.onload = schedule
    logoImg.src = logo.currentSrc || logo.src
    // whatever happens, the opening never keeps the logo from the bar, or the words from the page
    const failsafe = window.setTimeout(() => {
      if (!disposed && b && phase !== 'cycle') skipOpening(b, performance.now(), false)
    }, 14000)
    build()
    if (!reduced) raf = requestAnimationFrame(frame)

    return () => {
      disposed = true
      rebuild.current = null
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      clearTimeout(failsafe)
      ro.disconnect()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('wheel', onWheel, { capture: true })
      window.removeEventListener('touchstart', onTouchStart, { capture: true })
      window.removeEventListener('touchmove', onTouchMove, { capture: true })
      window.removeEventListener('keydown', onKey, { capture: true })
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('scroll', onAway)
      logoImg.onload = null
      glide.onload = null
      hideGlide()
      showNavLogo()
      for (const t of b?.tiles ?? []) release(t)
      dropCanvases(introForm)
      dropCanvases(logoForm)
      layer.remove()
      lctx.setTransform(1, 0, 0, 1, 0, 0)
      lctx.clearRect(0, 0, lane.width, lane.height)
      lane.width = 0
      lane.height = 0
      lane.removeAttribute('style')
      for (const el of [...captions, ...pictures]) {
        el.style.opacity = '0'
        el.style.visibility = 'hidden'
      }
      setOpacity(logo, 1)
      ringMask('', frontClip)
    }
  }, [reduced])

  return null
}
