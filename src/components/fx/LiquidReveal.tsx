import { useEffect, useRef } from 'react'
import { Photo, photoUrl } from './Photo'

/**
 * Liquid cursor reveal: the photo sits in brand duotone; the pointer leaves a soft,
 * fluid trail that dissolves the duotone and shows the true colour underneath,
 * which then slowly closes again. On touch screens a slow drifting bloom does the same.
 */
export function LiquidReveal({
  name,
  alt,
  className = '',
  reduced,
}: {
  name: string
  alt: string
  className?: string
  reduced: boolean
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (reduced) return
    const el = wrap.current!
    const canvas = cv.current!
    const ctx = canvas.getContext('2d')!
    const img = new Image()
    img.src = photoUrl(name, true, window.innerWidth < 900)
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    let W = 0
    let H = 0
    let raf = 0
    let visible = false
    let last: { x: number; y: number } | null = null
    let lastMove = 0
    type Drop = { x: number; y: number; r: number; life: number; seed: number }
    const drops: Drop[] = []

    const size = () => {
      const r = el.getBoundingClientRect()
      W = r.width
      H = r.height
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
    }

    const add = (x: number, y: number, r: number) => {
      drops.push({ x, y, r, life: 1, seed: Math.random() * 100 })
      if (drops.length > 140) drops.shift()
    }

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      lastMove = performance.now()
      if (last) {
        const d = Math.hypot(x - last.x, y - last.y)
        const steps = Math.min(8, Math.ceil(d / 14))
        for (let i = 1; i <= steps; i++) {
          const t = i / steps
          add(last.x + (x - last.x) * t, last.y + (y - last.y) * t, Math.min(W, H) * (0.07 + Math.min(d, 80) / 1400))
        }
      } else add(x, y, Math.min(W, H) * 0.08)
      last = { x, y }
    }
    const onLeave = () => (last = null)

    // cover-fit the duotone image
    const drawImage = () => {
      const ir = img.width / img.height
      const cr = W / H
      let dw = W
      let dh = H
      if (ir > cr) dw = H * ir
      else dh = W / ir
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh)
    }

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (!img.complete || !img.width) return
      // idle bloom on touch or when the pointer has been still for a while
      if (now - lastMove > 2600) {
        const t = now / 1000
        add(W * (0.5 + Math.sin(t * 0.37) * 0.28), H * (0.5 + Math.cos(t * 0.29) * 0.26), Math.min(W, H) * 0.09)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, W, H)
      drawImage()
      ctx.globalCompositeOperation = 'destination-out'
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]
        d.life -= 0.0075
        if (d.life <= 0) {
          drops.splice(i, 1)
          continue
        }
        const grow = d.r * (1 + (1 - d.life) * 1.1)
        // three wobbling lobes per drop give the edge an organic, liquid quality
        for (let k = 0; k < 3; k++) {
          const a = d.seed + k * 2.1 + now * 0.0006
          const ox = Math.cos(a) * grow * 0.22
          const oy = Math.sin(a * 1.3) * grow * 0.22
          const g = ctx.createRadialGradient(d.x + ox, d.y + oy, 0, d.x + ox, d.y + oy, grow)
          const alpha = Math.min(1, d.life * 1.25) * 0.55
          g.addColorStop(0, `rgba(0,0,0,${alpha})`)
          g.addColorStop(0.6, `rgba(0,0,0,${alpha * 0.6})`)
          g.addColorStop(1, 'rgba(0,0,0,0)')
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.arc(d.x + ox, d.y + oy, grow, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    const ro = new ResizeObserver(size)
    ro.observe(el)
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      cancelAnimationFrame(raf)
      if (visible) raf = requestAnimationFrame(loop)
    })
    io.observe(el)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    size()
    return () => {
      ro.disconnect()
      io.disconnect()
      cancelAnimationFrame(raf)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [name, reduced])

  return (
    <div ref={wrap} className={`relative overflow-hidden ${className}`}>
      <Photo name={name} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
      {reduced ? (
        <Photo name={name} alt="" duo className="absolute inset-0 h-full w-full object-cover opacity-80" />
      ) : (
        <canvas ref={cv} aria-hidden className="absolute inset-0 h-full w-full" />
      )}
    </div>
  )
}
