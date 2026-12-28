import { useEffect, useRef } from 'react'

/** Faint dots drifting over every page; they ease away from the cursor and drift back.
 *  One fixed canvas, no pointer events; still under reduced motion, paused when the tab is hidden. */
const TONES = ['#4120a9', '#6a3fd8', '#a58ae8']

export default function DriftDots() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = ref.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    type Dot = { x: number; y: number; vx: number; vy: number; r: number; a: number; hue: number }
    let dots: Dot[] = []
    let W = 0, H = 0, dpr = 1, raf = 0
    const mouse = { x: -1e4, y: -1e4 }

    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1)
      W = window.innerWidth
      H = window.innerHeight
      cv.width = W * dpr
      cv.height = H * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      // a fine speckle over the whole screen, like the particle mark: one per ~2 600 px², kept faint
      const n = Math.round(Math.min(650, (W * H) / 2600))
      dots = Array.from({ length: n }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.2,
        vy: (Math.random() - 0.5) * 0.2,
        r: 0.4 + Math.random() * Math.random() * 1.1,
        a: 0.1 + Math.random() * 0.22,
        hue: Math.floor(Math.random() * 3),
      }))
    }

    const draw = () => {
      ctx.clearRect(0, 0, W, H)
      // three purples from the mark: deep brand, violet and soft lilac; specks are tiny squares
      for (const d of dots) {
        ctx.globalAlpha = d.a
        ctx.fillStyle = TONES[d.hue]
        const s = d.r * 2
        ctx.fillRect(d.x - d.r, d.y - d.r, s, s)
      }
      ctx.globalAlpha = 1
    }

    const R = 130
    const tick = () => {
      for (const d of dots) {
        // a slow wander
        d.vx += (Math.random() - 0.5) * 0.02
        d.vy += (Math.random() - 0.5) * 0.02
        // pushed gently from the cursor
        const dx = d.x - mouse.x, dy = d.y - mouse.y
        const dist = Math.hypot(dx, dy)
        if (dist < R && dist > 0.1) {
          const f = (1 - dist / R) * 0.6
          d.vx += (dx / dist) * f
          d.vy += (dy / dist) * f
        }
        d.vx *= 0.96
        d.vy *= 0.96
        // never quite stop
        const sp = Math.hypot(d.vx, d.vy)
        if (sp < 0.08) { d.vx += (Math.random() - 0.5) * 0.05; d.vy += (Math.random() - 0.5) * 0.05 }
        d.x += d.vx
        d.y += d.vy
        if (d.x < -10) d.x = W + 10; else if (d.x > W + 10) d.x = -10
        if (d.y < -10) d.y = H + 10; else if (d.y > H + 10) d.y = -10
      }
      draw()
      raf = requestAnimationFrame(tick)
    }

    const onMove = (e: PointerEvent) => { mouse.x = e.clientX; mouse.y = e.clientY }
    const onLeave = () => { mouse.x = mouse.y = -1e4 }
    const onVis = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden && !still) raf = requestAnimationFrame(tick)
    }

    size()
    if (still) draw()
    else raf = requestAnimationFrame(tick)
    window.addEventListener('resize', size)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', size)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onMove)
      document.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 h-full w-full"
      style={{ zIndex: 5 }}
    />
  )
}
