import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { computeLayout } from '../../lib/journey/engine'
import { detectTier, usePrefersReducedMotion } from '../../lib/hooks'
import { mulberry32 } from '../../lib/journey/sampler'

/**
 * The Medwell mark drawn in ink: particles sampled from the logo, given a little depth,
 * gathering out of the dark and turning slowly in 3D. Same palette and point shader as the
 * home page's foetus so the two read as one family.
 *
 * With `flyTo`, the dots live in a full-screen layer: as the page scrolls they leave the mark
 * and fly down into the opening fetus of that section, where it gathers out of them.
 */

const MARK_SRC = '/img/medwell-mark.png'
const SPIN = (Math.PI * 2) / 18 // one full turn every 18 s

const VERT = `
attribute vec3 a_target;
attribute vec3 a_start;
attribute vec4 a_seed; // delay, tone, size, phase
attribute float a_alpha;
uniform float u_t;
uniform float u_build;
uniform float u_rotY;
uniform float u_rotX;
uniform vec2 u_res;
uniform vec2 u_center;
uniform float u_scale;
uniform float u_dpr;
uniform float u_fly;
uniform vec2 u_dest;
uniform float u_destR;
varying float v_tone;
varying float v_alpha;
void main(){
  float k = clamp((u_build - a_seed.x) / 1.8, 0.0, 1.0);
  k = 1.0 - pow(1.0 - k, 3.0);
  vec3 p = mix(a_start, a_target, k);
  float ph = a_seed.w * 6.2831;
  p += 0.005 * vec3(sin(u_t * 1.3 + ph), cos(u_t * 1.1 + ph * 1.7), sin(u_t * 0.9 + ph * 0.6));
  float cy = cos(u_rotY), sy = sin(u_rotY);
  p = vec3(cy * p.x + sy * p.z, p.y, -sy * p.x + cy * p.z);
  float cx = cos(u_rotX), sx = sin(u_rotX);
  p = vec3(p.x, cx * p.y - sx * p.z, sx * p.y + cx * p.z);
  float persp = 2.8 / (2.8 - p.z);
  vec2 s = u_center + p.xy * persp * u_scale;
  // flight: each dot sets off at its own moment and lands somewhere inside the fetus
  float f = clamp((u_fly * 1.5 - a_seed.x * 0.55) / 0.95, 0.0, 1.0);
  f = f * f * (3.0 - 2.0 * f);
  vec2 land = u_dest + vec2(cos(a_seed.w * 6.2831), sin(a_seed.w * 6.2831)) * sqrt(fract(a_seed.w * 7.31)) * u_destR;
  vec2 bow = vec2(sin(a_seed.w * 12.7), cos(a_seed.w * 9.1)) * u_destR * 0.9 * sin(f * 3.14159);
  s = mix(s, land, f) + bow;
  gl_Position = vec4(s.x / u_res.x * 2.0 - 1.0, 1.0 - s.y / u_res.y * 2.0, 0.0, 1.0);
  gl_PointSize = max(1.0, a_seed.z * persp * u_dpr);
  v_tone = a_seed.y;
  // nearer points glow a little brighter, which sells the turn
  v_alpha = a_alpha * (0.55 + 0.45 * clamp(p.z * 1.6 + 0.5, 0.0, 1.0)) * (0.25 + 0.75 * k) * (1.0 - smoothstep(0.7, 1.0, f));
}`

const FRAG = `
precision mediump float;
varying float v_alpha;
varying float v_tone;
void main(){
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d);
  float a = v_alpha * (1.0 - smoothstep(0.2, 0.5, r));
  vec3 lilac = vec3(0.70, 0.63, 0.92);
  vec3 violet = vec3(0.416, 0.247, 0.847);
  vec3 indigo = vec3(0.255, 0.125, 0.663);
  vec3 col = mix(lilac, violet, smoothstep(0.0, 0.6, v_tone));
  col = mix(col, indigo, smoothstep(0.55, 1.05, v_tone));
  col = mix(col, vec3(0.17, 0.08, 0.45), clamp(v_tone - 1.05, 0.0, 1.0));
  gl_FragColor = vec4(col * a, a);
}`

interface Cloud {
  target: Float32Array
  start: Float32Array
  seed: Float32Array
  alpha: Float32Array
  n: number
}

function buildCloud(img: HTMLImageElement, markCount: number, dustCount: number): Cloud {
  const w = img.naturalWidth
  const h = img.naturalHeight
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0)
  const data = ctx.getImageData(0, 0, w, h).data
  const A = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : data[(y * w + x) * 4 + 3])

  // every inked pixel is a candidate; edge pixels are flagged so the outline reads crisply
  const cand: number[] = []
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) if (A(x, y) > 110) cand.push(x, y)

  const rnd = mulberry32(2021)
  const n = markCount + dustCount
  const target = new Float32Array(n * 3)
  const start = new Float32Array(n * 3)
  const seed = new Float32Array(n * 4)
  const alpha = new Float32Array(n)
  const unit = Math.max(w, h)

  for (let i = 0; i < markCount; i++) {
    const j = ((rnd() * cand.length) / 2) | 0
    const px = cand[j * 2]
    const py = cand[j * 2 + 1]
    const edge = A(px + 2, py) < 60 || A(px - 2, py) < 60 || A(px, py + 2) < 60 || A(px, py - 2) < 60
    target[i * 3] = (px + rnd() - w / 2) / unit
    target[i * 3 + 1] = (py + rnd() - h / 2) / unit
    target[i * 3 + 2] = (rnd() - 0.5) * 0.09
    // gather in from a wide, slightly flattened shell
    const th = rnd() * Math.PI * 2
    const r = 0.9 + rnd() * 1.4
    start[i * 3] = Math.cos(th) * r
    start[i * 3 + 1] = Math.sin(th) * r * 0.7
    start[i * 3 + 2] = (rnd() - 0.5) * 1.2
    seed[i * 4] = rnd() * 0.9 // delay
    seed[i * 4 + 1] = edge ? 0.9 + rnd() * 0.7 : 0.3 + rnd() * 0.7 // tone
    seed[i * 4 + 2] = 1.2 + rnd() * (edge ? 1.7 : 1.3) // size
    seed[i * 4 + 3] = rnd()
    alpha[i] = edge ? 0.95 : 0.7
  }

  // a faint halo of static orbiting the mark
  for (let i = markCount; i < n; i++) {
    const th = rnd() * Math.PI * 2
    const ph = Math.acos(rnd() * 2 - 1)
    const r = 0.62 + Math.pow(rnd(), 0.7) * 0.75
    const x = Math.sin(ph) * Math.cos(th) * r
    const y = Math.cos(ph) * r * 0.85
    const z = Math.sin(ph) * Math.sin(th) * r
    target.set([x, y, z], i * 3)
    start.set([x * 1.4, y * 1.4, z * 1.4], i * 3)
    seed[i * 4] = rnd() * 0.6
    seed[i * 4 + 1] = 0.15 + rnd() * 0.6
    seed[i * 4 + 2] = 0.8 + rnd() * 1.1
    seed[i * 4 + 3] = rnd()
    alpha[i] = 0.12 + rnd() * 0.2
  }
  return { target, start, seed, alpha, n }
}

export function LogoParticles({ className = '', flyTo }: { className?: string; flyTo?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const anchorRef = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true })
    if (!gl) {
      setFallback(true)
      return
    }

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
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link')
    } catch {
      setFallback(true)
      return
    }
    gl.useProgram(prog)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.clearColor(0, 0, 0, 0)

    const U = (name: string) => gl.getUniformLocation(prog, name)
    const u = {
      t: U('u_t'),
      build: U('u_build'),
      rotY: U('u_rotY'),
      rotX: U('u_rotX'),
      res: U('u_res'),
      center: U('u_center'),
      scale: U('u_scale'),
      dpr: U('u_dpr'),
      fly: U('u_fly'),
      dest: U('u_dest'),
      destR: U('u_destR'),
    }
    const buffers: WebGLBuffer[] = []
    const attr = (name: string, arr: Float32Array, size: number) => {
      const loc = gl.getAttribLocation(prog, name)
      const b = gl.createBuffer()!
      buffers.push(b)
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW)
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0)
    }

    const tier = detectTier()
    const counts = tier === 'high' ? [9000, 1600] : tier === 'mid' ? [5200, 900] : [2800, 500]

    let n = 0
    let raf = 0
    let alive = true
    let visible = true
    let cssW = 0
    let cssH = 0
    let dpr = 1
    let t0 = 0
    let last = 0
    let angle = -0.5
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 }

    const resize = () => {
      const r = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      cssW = r.width
      cssH = r.height
      canvas.width = Math.max(1, Math.round(cssW * dpr))
      canvas.height = Math.max(1, Math.round(cssH * dpr))
      gl.viewport(0, 0, canvas.width, canvas.height)
    }

    const frame = (now: number) => {
      raf = 0
      if (!alive) return
      if (!t0) t0 = now
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0)
      last = now
      const t = (now - t0) / 1000
      if (!reduced) angle += SPIN * dt
      tilt.x += (tilt.tx - tilt.x) * 0.05
      tilt.y += (tilt.ty - tilt.y) * 0.05

      // the box the mark is composed in: the canvas itself, or (when flying) the hero slot
      const box = flyTo && anchorRef.current ? anchorRef.current.getBoundingClientRect() : null
      const bw = box ? box.width : cssW
      const bh = box ? box.height : cssH
      const bx = box ? box.left : 0
      const by = box ? box.top : 0
      let fly = 0
      let dest = [0, 0]
      let destR = 1
      const target = flyTo ? document.getElementById(flyTo) : null
      if (target) {
        const vh0 = window.innerHeight
        const jt = target.getBoundingClientRect().top
        fly = Math.min(1, Math.max(0, (vh0 * 0.85 - jt) / (vh0 * 0.8)))
        const L = computeLayout(window.innerWidth, vh0, 0, true)
        dest = [L.fx, jt + L.fy]
        destR = L.fSize * 0.3
      }
      // desktop: the mark sits to the right of the title; phones: above it
      const wide = bw >= 768
      // on phones the hero leaves the top ~half of the first screen free for the mark
      const vh = window.innerHeight
      const top = 72
      const room = vh * 0.47 - top
      const cx = bx + (wide ? bw * 0.72 : bw * 0.5)
      const cy = by + (wide ? bh * 0.44 : top + room / 2)
      const scale = wide ? Math.min(bw * 0.34, bh * 0.62) : Math.min(bw * 0.6, room * 0.8)

      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(u.t, reduced ? 0 : t)
      gl.uniform1f(u.build, reduced ? 10 : t)
      gl.uniform1f(u.rotY, angle + tilt.x * 0.45)
      gl.uniform1f(u.rotX, 0.12 + tilt.y * 0.25)
      gl.uniform2f(u.res, cssW, cssH)
      gl.uniform2f(u.center, cx, cy)
      gl.uniform1f(u.scale, scale)
      gl.uniform1f(u.dpr, dpr)
      gl.uniform1f(u.fly, reduced ? (fly > 0.5 ? 1 : 0) : fly)
      gl.uniform2f(u.dest, dest[0], dest[1])
      gl.uniform1f(u.destR, destR)
      if (fly < 1) gl.drawArrays(gl.POINTS, 0, n)
      if (visible && (!reduced || flyTo)) raf = requestAnimationFrame(frame)
    }
    const kick = () => {
      if (!raf && alive) raf = requestAnimationFrame(frame)
    }

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      tilt.tx = (e.clientX / window.innerWidth) * 2 - 1
      tilt.ty = (e.clientY / window.innerHeight) * 2 - 1
    }
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting && !document.hidden
      if (visible) {
        last = 0
        kick()
      }
    })
    const onVis = () => {
      visible = !document.hidden
      if (visible) {
        last = 0
        kick()
      }
    }
    const ro = new ResizeObserver(() => {
      resize()
      kick()
    })

    const img = new Image()
    img.decoding = 'async'
    img.src = MARK_SRC
    img.onload = () => {
      if (!alive) return
      const cloud = buildCloud(img, counts[0], counts[1])
      n = cloud.n
      attr('a_target', cloud.target, 3)
      attr('a_start', cloud.start, 3)
      attr('a_seed', cloud.seed, 4)
      attr('a_alpha', cloud.alpha, 1)
      resize()
      ro.observe(canvas)
      io.observe(canvas)
      kick()
    }
    img.onerror = () => setFallback(true)
    window.addEventListener('pointermove', onPointer, { passive: true })
    document.addEventListener('visibilitychange', onVis)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('pointermove', onPointer)
      document.removeEventListener('visibilitychange', onVis)
      buffers.forEach((b) => gl.deleteBuffer(b))
      gl.deleteProgram(prog)
    }
  }, [reduced, flyTo])

  if (fallback)
    return (
      <div aria-hidden className={`grid place-items-center ${className}`}>
        <img src={MARK_SRC} alt="" className="w-[38vmin] opacity-25 md:ml-[44%] md:-mt-[10%]" />
      </div>
    )
  if (flyTo)
    return (
      <>
        <div ref={anchorRef} aria-hidden className={className} />
        {createPortal(<canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-[15] block h-full w-full" />, document.body)}
      </>
    )
  return <canvas ref={canvasRef} aria-hidden className={`block ${className}`} />
}
