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
        <span className="text-glow">{suffix}</span>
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
          className="display mt-6 max-w-5xl text-[2.7rem] sm:text-6xl lg:text-[5.4rem]"
          text={'No problem is too small.\n*We are here for you.*'}
        />
      </div>

      {/* full-bleed photograph that opens to the edges, figures set on it */}
      <motion.div ref={band} style={{ clipPath: clip }} className="relative mt-16 h-[110svh] overflow-hidden md:mt-24">
        <motion.div style={{ y: imgY }} className="absolute -inset-y-[14%] inset-x-0">
          <Photo
            name="mother-grass"
            alt="An expectant mother sitting in tall grass, face lifted to the sun"
            sizes="100vw"
            className="h-full w-full object-cover object-[50%_35%]"
          />
        </motion.div>
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-ink-950/70 via-ink-950/10 to-ink-950" />
        <div aria-hidden className="absolute inset-0 bg-plum/25 mix-blend-multiply" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[1400px] px-6 pb-16 md:px-12 md:pb-24">
          <dl className="grid grid-cols-2 gap-y-10 lg:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="flex flex-col-reverse gap-3 border-l border-white/25 pl-5 md:pl-8">
                <dt className="text-sm text-ivory/75">{s.label}</dt>
                <dd className="display text-[3.2rem] leading-none text-ivory sm:text-7xl lg:text-[6rem]">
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
              <h3 className="display text-3xl transition-[color,transform] duration-700 group-hover:translate-x-2 group-hover:text-glow md:col-span-6 md:text-[2.8rem]">
                {d.title}
              </h3>
              <p className="leading-relaxed text-muted md:col-span-5 md:col-start-8 md:pt-2">{d.body}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
