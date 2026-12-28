import { animate, motion, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { DIFFERENTIATORS, STATS } from '../data/clinic'
import { Photo } from './fx/Photo'
import { Kicker, Reveal, StaggerText } from './fx/Text'

function Counter({ value, suffix, plain }: { value: number; suffix: string; plain?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const reduce = useReducedMotion()
  const [n, setN] = useState(reduce || plain ? value : 0)
  useEffect(() => {
    if (!inView || reduce || plain) return
    const c = animate(0, value, { duration: 2, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setN(Math.round(v)) })
    return () => c.stop()
  }, [inView, reduce, plain, value])
  const shown = plain ? String(n) : n.toLocaleString('en-IN')
  return (
    <span ref={ref} className="tabular-nums" aria-label={`${plain ? value : value.toLocaleString('en-IN')}${suffix}`}>
      <span aria-hidden>
        {shown}
        <span className="grad-text">{suffix}</span>
      </span>
    </span>
  )
}

export function WhyMedwell() {
  const band = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: band, offset: ['start end', 'end start'] })
  const imgY = useTransform(scrollYProgress, [0, 1], ['-12%', '12%'])
  const clip = useTransform(scrollYProgress, [0, 0.35], ['inset(8% 6% 8% 6% round 2rem)', 'inset(0% 0% 0% 0% round 0rem)'])

  return (
    <section id="why" className="relative overflow-hidden bg-ink-950 pt-28 md:pt-44">
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-12">
        <Kicker>Why Medwell</Kicker>
        <StaggerText
          as="h2"
          className="display mt-6 max-w-5xl text-[1.9rem] min-[400px]:text-[2.1rem] sm:text-[2.6rem] lg:text-[3.4rem]"
          text={'No problem is too small.\n*We are here for you.*'}
        />
      </div>

      {/* full-bleed photograph that opens to the edges, figures set on it */}
      <motion.div ref={band} style={{ clipPath: clip }} className="relative mt-16 h-[110svh] overflow-hidden md:mt-24">
        <motion.div style={{ y: imgY }} className="absolute -inset-y-[14%] inset-x-0">
          <Photo
            name="newborn-window"
            alt="An expectant mother sitting in tall grass, face lifted to the sun"
            sizes="100vw"
            className="h-full w-full object-cover object-[50%_35%]"
          />
        </motion.div>
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-ink-950 via-transparent to-[#15102b]/75" />
        {/* a deeper shade behind the figures so the violet "+" reads against the photo */}
        <div aria-hidden className="absolute inset-0 bg-[#0c0818]/55" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[#0c0818]/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[1400px] px-6 pb-16 md:px-12 md:pb-24">
          <dl className="grid grid-cols-2 gap-y-10 lg:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="flex flex-col-reverse gap-3 border-l border-[rgb(255_255_255/0.35)] pl-5 md:pl-8">
                <dt className="text-[0.68rem] font-medium tracking-[0.2em] text-ivory/75">{s.label}</dt>
                <dd className="display text-[2rem] leading-none text-ivory min-[400px]:text-[2.3rem] sm:text-[2.8rem] lg:text-[3.6rem]">
                  <Counter value={s.value} suffix={s.suffix} plain={s.plain} />
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 text-xs text-ivory/55">Figures as published by Medwell Women’s Speciality Clinic.</p>
        </div>
      </motion.div>

      <div className="relative mx-auto max-w-[1400px] px-6 pb-28 md:px-12 md:pb-44">
        <ul className="mt-20 md:mt-28">
          {DIFFERENTIATORS.map((d, i) => (
            <Reveal
              as="li"
              key={d.title}
              delay={i * 0.04}
              className="group grid gap-3 border-t border-white/10 py-9 last:border-b md:grid-cols-12 md:gap-8 md:py-12"
            >
              <h3 className="display flex items-baseline gap-5 text-[1.45rem] leading-[1.1] transition-[color,transform] duration-700 group-hover:translate-x-2 group-hover:text-glow md:col-span-6 md:text-[2.1rem]">
                <span className="index-num shrink-0 text-sm tracking-normal md:text-base">{String(i + 1).padStart(2, '0')}</span>
                <span>{d.title}</span>
              </h3>
              <p className="leading-relaxed text-muted md:col-span-5 md:col-start-8 md:pt-2">{d.body}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
