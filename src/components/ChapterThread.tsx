import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import type { Pt } from '../lib/thread/curve'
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
    // a spiral opening outwards: what comes next (ends cleanly at the end of the spiral)
    arc(150, (t) => {
      const th = -Math.PI / 2 - t * Math.PI * 4
      const r = 0.08 + 0.6 * t
      return [r * Math.cos(th), r * Math.sin(th) + 0.04]
    })
    return p
  }
  add(0, 1)
  return p
}


export function ChapterThread() {
  const ref = useRef<HTMLElement>(null)
  const discs = useRef<(HTMLDivElement | null)[]>([])
  const reduced = usePrefersReducedMotion()
  const [reached, setReached] = useState(-1)

  useEffect(() => {
    const sec = ref.current
    if (!sec) return
    // the rope itself is the page's one thread (ThreadStory): this lays out its path through the
    // signs, in page coordinates, and lights each chapter as the thread's head gets past its sign
    let exits: number[] = []
    let raf = 0
    let sent = ''
    const build = () => {
      const ds = discs.current.filter(Boolean) as HTMLDivElement[]
      if (!ds.length) return
      const mobile = sec.clientWidth < 768
      const cs = ds.map((el) => {
        const r = el.getBoundingClientRect()
        return { x: r.left + scrollX + r.width / 2, y: r.top + scrollY + r.height / 2, r: r.width / 2 }
      })
      const pts: Pt[] = []
      cs.forEach((c, i) => {
        const s = c.r * 0.62
        const glyph = sign(CHAPTERS[i].id).map(([x, y]): Pt => [c.x + x * s, c.y + y * s])
        const isLast = i === CHAPTERS.length - 1
        if (isLast) {
          pts.push([c.x, c.y - c.r - 18], ...glyph)
        } else {
          pts.push([c.x, c.y - c.r - 18], ...glyph, [c.x, c.y + c.r + 18])
        }
        const n = cs[i + 1]
        if (n) {
          const mid = (c.y + c.r + n.y - n.r) / 2
          pts.push([c.x + (mobile ? 10 : 26), mid - 20], [n.x - (mobile ? 6 : 18), mid + 20])
        }
      })
      exits = cs.map((c, i) => (i === CHAPTERS.length - 1 ? c.y + c.r * 0.05 : c.y + c.r * 0.7))
      const key = pts.map((p) => p.map(Math.round).join(',')).join(' ')
      if (key !== sent) {
        sent = key
        ;(window as unknown as { __medwellChapter?: { pts: Pt[] } }).__medwellChapter = { pts }
        dispatchEvent(new Event('medwell:chapter-path'))
      }
    }
    const frame = () => {
      raf = 0
      const head = reduced ? Infinity : scrollY + innerHeight * 0.62
      let k = -1
      exits.forEach((y, i) => {
        if (head >= y) k = i
      })
      setReached(k)
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const rebuild = () => {
      build()
      kick()
    }
    rebuild()
    const t = window.setTimeout(rebuild, 1200)
    const ro = new ResizeObserver(rebuild)
    ro.observe(sec)
    addEventListener('scroll', kick, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(t)
      ro.disconnect()
      removeEventListener('scroll', kick)
    }
  }, [reduced])

  return (
    <section ref={ref} data-rail="Every chapter" aria-labelledby="chapters-title" className="relative bg-ink-950">
      <div className="relative pb-[clamp(3.5rem,7svh,5.5rem)]">
        <header className="mx-auto max-w-[44rem] px-6 pt-[clamp(3.5rem,8svh,6rem)] text-center">
          <p className="kicker">Every stage of womanhood</p>
          <h2 id="chapters-title" className="display mt-4 text-[clamp(2.4rem,5vw,4.2rem)] leading-[1.04]">
            For every <em className="text-brand">chapter.</em>
          </h2>
          <p className="mx-auto mt-5 max-w-[30rem] text-[1.02rem] leading-relaxed text-text/60">
            Scroll to see how one thread of care connects each stage of a woman’s health.
          </p>
        </header>

        <ol className="mx-auto mt-[clamp(2.5rem,7svh,4.5rem)] grid max-w-[1100px] gap-[clamp(3rem,9svh,5.5rem)] px-6 md:px-12">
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

