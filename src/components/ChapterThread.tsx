import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { buildCurve, type Pt } from '../lib/thread/curve'
import { FibreThread } from '../lib/thread/fibre'
import { usePrefersReducedMotion } from '../lib/hooks'

/** "For every chapter": one thread down the page that, at each chapter of a woman's health, draws
 *  that chapter's sign inside a soft disc, then runs on to the next. Laid as the visitor scrolls,
 *  just ahead of where they are reading. Wording follows the clinic's own services. */
const CHAPTERS = [
  { id: 'adolescent', title: 'Adolescent health', body: 'Support through puberty, menstrual changes, HPV vaccination discussions and growing confidence.', disc: '#efe8fb' },
  { id: 'fertility', title: 'Fertility & preconception', body: 'Guidance for reproductive health, planning a pregnancy and fertility concerns.', disc: '#fbeee4' },
  { id: 'pregnancy', title: 'Pregnancy & maternity', body: 'Thoughtful antenatal care, ultrasound consultations and support into motherhood.', disc: '#efe8fb' },
  { id: 'gynae', title: 'Gynaecological care', body: 'Consultations for menstrual concerns, pelvic health, screening and general gynaecological wellbeing.', disc: '#e7efe6' },
  { id: 'menopause', title: 'Menopause & beyond', body: 'Personalised conversations about perimenopause, menopause and long-term wellbeing.', disc: '#fbeee4' },
] as const
type Id = (typeof CHAPTERS)[number]['id']

/** each sign as one stroke, in a unit disc (y down): in at the top (0, −1), out at the bottom (0, 1) */
function sign(id: Id): Pt[] {
  const p: Pt[] = [[0, -1]]
  const add = (x: number, y: number) => p.push([x, y])
  const arc = (n: number, f: (t: number) => Pt) => {
    for (let i = 0; i <= n; i++) add(...f(i / n))
  }
  if (id === 'adolescent') {
    // a five-petalled flower round a small heart of a centre
    add(0, -0.62)
    arc(150, (t) => {
      const th = -Math.PI / 2 + t * Math.PI * 2
      const r = 0.22 + 0.42 * Math.abs(Math.sin((5 / 2) * (th + Math.PI / 2)))
      return [r * Math.cos(th), r * Math.sin(th)]
    })
    add(0, 0.2)
  } else if (id === 'fertility') {
    // a heart, with a seed of a loop inside
    arc(110, (t) => {
      const a = t * Math.PI * 2
      const x = 16 * Math.sin(a) ** 3
      const y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))
      return [x / 26, (y + 2) / 24]
    })
    arc(40, (t) => [0.12 * Math.sin(t * Math.PI * 2), -0.12 + 0.24 * t])
  } else if (id === 'pregnancy') {
    // a spiral in to the centre, a new life held
    arc(160, (t) => {
      const th = -Math.PI / 2 + t * Math.PI * 5
      const r = 0.7 * (1 - t) + 0.06
      return [r * Math.cos(th), r * Math.sin(th)]
    })
    add(0.08, 0.3)
  } else if (id === 'gynae') {
    // the uterus and its two ovaries: a soft cup with a loop at either side
    add(0, -0.45)
    arc(30, (t) => [-0.32 * Math.sin(t * Math.PI * 0.5), -0.45 + 0.02 * t])
    arc(40, (t) => {
      const a = Math.PI * 2 * t
      return [-0.32 - 0.22 + 0.22 * Math.cos(a), -0.43 - 0.18 * Math.sin(a)]
    })
    arc(40, (t) => [-0.32 + 0.12 * t, -0.43 + 0.55 * Math.sin((t * Math.PI) / 2)])
    arc(30, (t) => [-0.2 + 0.4 * t, 0.12 + 0.12 * Math.sin(t * Math.PI)])
    arc(40, (t) => [0.2 + 0.12 * t, 0.12 - 0.55 * Math.sin(((1 - t) * Math.PI) / 2 + Math.PI / 2) + 0.0])
    arc(40, (t) => {
      const a = Math.PI * 2 * t
      return [0.32 + 0.22 - 0.22 * Math.cos(a), -0.43 - 0.18 * Math.sin(a)]
    })
    arc(30, (t) => [0.32 - 0.32 * t, -0.43])
    add(0, 0.42)
  } else {
    // a spiral opening outwards: what comes next
    arc(150, (t) => {
      const th = -Math.PI / 2 - t * Math.PI * 4
      const r = 0.08 + 0.6 * t
      return [r * Math.cos(th), r * Math.sin(th) + 0.04]
    })
  }
  add(0, 1)
  return p
}

const look = (mobile: boolean) => {
  const d = mobile ? 4 : 5
  return { d, pitch: d * 3.1, hairEvery: 7 }
}

export function ChapterThread() {
  const ref = useRef<HTMLElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const discs = useRef<(HTMLDivElement | null)[]>([])
  const reduced = usePrefersReducedMotion()
  const [reached, setReached] = useState(-1)

  useEffect(() => {
    const sec = ref.current
    const canvas = cv.current
    if (!sec || !canvas) return
    const ctx = canvas.getContext('2d')!
    let thread: FibreThread | null = null
    let marks: number[] = [] // arc length at which each sign is complete
    let W = 0
    let H = 0
    let dpr = 1
    let shown = 0
    let raf = 0

    const build = () => {
      dpr = Math.min(2, devicePixelRatio || 1)
      W = sec.clientWidth
      H = innerHeight
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      canvas.style.width = `${W}px`
      canvas.style.height = `${H}px`
      const top = sec.getBoundingClientRect().top + scrollY
      const mobile = W < 768
      const pts: Pt[] = []
      const ds = discs.current.filter(Boolean) as HTMLDivElement[]
      if (!ds.length) return
      const centre = (el: HTMLDivElement) => {
        const r = el.getBoundingClientRect()
        return { x: r.left - sec.getBoundingClientRect().left + r.width / 2, y: r.top + scrollY - top + r.height / 2, r: r.width / 2 }
      }
      const cs = ds.map(centre)
      // in from the top of the section, straight above the first disc
      pts.push([cs[0].x, 0], [cs[0].x + 6, cs[0].y * 0.4])
      const lens: number[] = []
      cs.forEach((c, i) => {
        const s = c.r * 0.62
        const glyph = sign(CHAPTERS[i].id).map(([x, y]): Pt => [c.x + x * s, c.y + y * s])
        pts.push([c.x, c.y - c.r - 18], ...glyph, [c.x, c.y + c.r + 18])
        lens.push(pts.length - 1)
        const n = cs[i + 1]
        if (n) {
          // a slow, hand-laid S between the discs
          const mid = (c.y + c.r + n.y - n.r) / 2
          pts.push([c.x + (mobile ? 10 : 26), mid - 20], [n.x - (mobile ? 6 : 18), mid + 20])
        }
      })
      const last = cs[cs.length - 1]
      pts.push([last.x, sec.offsetHeight])
      const curve = buildCurve(pts)
      thread = new FibreThread(curve, { ...look(mobile), seed: 21 })
      // arc length of each sign's end: the knot nearest each disc's exit
      marks = lens.map((k) => curve.knots[Math.min(curve.knots.length - 1, k)])
      sec.dataset.top = String(top)
    }

    const frame = () => {
      raf = 0
      if (!thread) return
      const top = Number(sec.dataset.top)
      const view = scrollY - top // the section's y at the top of the window
      // the thread is laid down to a little past the middle of the window
      const target = reduced ? thread.c.length : Math.max(0, Math.min(thread.c.length, lenAt(thread, view + H * 0.62)))
      shown += (target - shown) * (reduced ? 1 : 0.14)
      if (Math.abs(target - shown) < 0.5) shown = target
      ctx.setTransform(dpr, 0, 0, dpr, 0, -view * dpr)
      ctx.clearRect(0, view - 2, W, H + 4)
      thread.draw(ctx, shown, { clip: [0, view - 40, W, view + H + 40] })
      let k = -1
      marks.forEach((m, i) => {
        if (shown >= m - 4) k = i
      })
      setReached(k)
      if (Math.abs(target - shown) > 0.5) raf = requestAnimationFrame(frame)
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const rebuild = () => {
      build()
      kick()
    }
    rebuild()
    const t = window.setTimeout(rebuild, 1200) // after fonts and pictures settle
    addEventListener('scroll', kick, { passive: true })
    addEventListener('resize', rebuild)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(t)
      removeEventListener('scroll', kick)
      removeEventListener('resize', rebuild)
    }
  }, [reduced])

  return (
    <section ref={ref} data-rail="Every chapter" aria-labelledby="chapters-title" className="relative bg-ink-950">
      {/* the thread: a window-sized canvas that stays in view and draws the part of the section under it */}
      <div aria-hidden className="pointer-events-none sticky top-0 z-[1] h-svh">
        <canvas ref={cv} className="absolute inset-0" />
      </div>

      <div className="relative -mt-[100svh] pb-[clamp(6rem,14svh,10rem)]">
        <header className="mx-auto max-w-[44rem] px-6 pt-[clamp(6rem,16svh,11rem)] text-center">
          <p className="kicker">Every stage of womanhood</p>
          <h2 id="chapters-title" className="display mt-4 text-[clamp(2.4rem,5vw,4.2rem)] leading-[1.04]">
            For every <em className="text-brand">chapter.</em>
          </h2>
          <p className="mx-auto mt-5 max-w-[30rem] text-[1.02rem] leading-relaxed text-text/60">
            Scroll to see how one thread of care connects each stage of a woman’s health.
          </p>
        </header>

        <ol className="mx-auto mt-[clamp(4rem,12svh,8rem)] grid max-w-[1100px] gap-[clamp(5rem,16svh,10rem)] px-6 md:px-12">
          {CHAPTERS.map((c, i) => {
            const right = i % 2 === 0
            const on = reached >= i
            return (
              <li key={c.id} className="grid grid-cols-[auto_1fr] items-center gap-6 md:grid-cols-[1fr_auto_1fr] md:gap-14">
                <div
                  ref={(el) => {
                    discs.current[i] = el
                  }}
                  className="relative size-[clamp(7rem,26vw,10rem)] rounded-full transition-[transform,box-shadow] duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)] md:col-start-2 md:size-[clamp(10rem,15vw,13rem)]"
                  style={{
                    background: `radial-gradient(circle at 38% 32%, #fff 0%, ${c.disc} 62%)`,
                    transform: on ? 'scale(1)' : 'scale(0.86)',
                    boxShadow: on ? `0 24px 60px -28px rgba(65,32,169,0.35)` : 'none',
                  }}
                />
                <motion.div
                  initial={false}
                  animate={{ opacity: on ? 1 : 0.18, x: on ? 0 : right ? 18 : -18 }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  className={`max-w-[22rem] ${right ? 'md:col-start-3' : 'md:col-start-1 md:row-start-1 md:justify-self-end md:text-right'}`}
                >
                  <p className="index-num text-xs">{String(i + 1).padStart(2, '0')}</p>
                  <h3 className="display mt-2 text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.1] text-brand">{c.title}</h3>
                  <p className="mt-3 leading-relaxed text-text/65">{c.body}</p>
                  <a href="/contact/" className="link-draw mt-4 inline-block text-sm font-semibold text-text/85">
                    Discuss your needs
                  </a>
                </motion.div>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

/** arc length at which the thread first gets down to y (section coordinates) */
function lenAt(t: FibreThread, y: number) {
  const c = t.c
  const { maxY, n, step } = c
  if (y <= maxY[0]) return 0
  if (y >= maxY[n - 1]) return c.length
  let lo = 0
  let hi = n - 1
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1
    if (maxY[m] <= y) lo = m
    else hi = m
  }
  return lo * step
}
