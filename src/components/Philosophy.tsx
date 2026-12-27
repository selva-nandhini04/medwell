import { motion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'
import { PHILOSOPHY, STATS } from '../data/clinic'
import { usePrefersReducedMotion } from '../lib/hooks'
import { KickZone } from './fx/KickZone'
import { LiquidReveal } from './fx/LiquidReveal'
import { Kicker, Reveal, StaggerText } from './fx/Text'

export function Philosophy() {
  const ref = useRef<HTMLElement>(null)
  const reduced = usePrefersReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const quoteX = useTransform(scrollYProgress, [0, 1], ['8%', '-14%'])
  const imgY = useTransform(scrollYProgress, [0, 1], ['6%', '-6%'])

  return (
    <section id="about" ref={ref} className="relative overflow-hidden bg-ink-950 pb-32 pt-28 md:pb-48 md:pt-44">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(60% 40% at 85% 20%, rgba(113,55,165,0.18), transparent 70%)' }}
      />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-12">
        <Kicker>Our philosophy</Kicker>
        <StaggerText
          className="display mt-6 max-w-[17ch] text-[1.9rem] min-[400px]:text-[2.1rem] sm:text-[2.8rem] lg:text-[3.6rem]"
          text={'Care that understands\n*every stage*\nof womanhood.'}
        />

        <div className="mt-20 grid items-end gap-14 md:mt-28 md:grid-cols-12 md:gap-10">
          <motion.div style={{ y: imgY }} className="md:col-span-7">
            <KickZone reduced={reduced} className="rounded-[2rem]">
              <LiquidReveal
                name="bump-light"
                alt="An expectant mother in soft window light, hands resting on her belly"
                reduced={reduced}
                className="aspect-[4/5] rounded-[2rem] md:aspect-[5/6] md:cursor-crosshair"
              />
            </KickZone>
            <p className="mt-4 text-sm text-muted [@media(hover:none)]:hidden">
              <span className="accent text-base text-lavender">Move across the image</span> — care that brings the colour back. Click the bump to feel a little kick.
            </p>
            <p className="mt-4 hidden text-sm text-muted [@media(hover:none)]:block">
              <span className="accent text-base text-lavender">Tap the bump</span> — and feel a little kick.
            </p>
          </motion.div>
          <div className="flex flex-col gap-8 md:col-span-4 md:col-start-9 md:pb-16">
            <Reveal>
              <p className="text-xl leading-relaxed text-text/90 md:text-[1.35rem]">{PHILOSOPHY.intro}</p>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="leading-relaxed text-muted">{PHILOSOPHY.bridge}</p>
            </Reveal>
            <Reveal delay={0.15}>
              <p className="leading-relaxed text-muted">{PHILOSOPHY.belief}</p>
            </Reveal>
            <Reveal delay={0.2}>
              <ul className="flex flex-wrap gap-2.5" aria-label="Medwell at a glance">
                <li className="chip">Thanjavur</li>
                {STATS.map((st) => (
                  <li key={st.label} className="chip">
                    {st.plain ? `Since ${st.value}` : `${st.value.toLocaleString('en-IN')}${st.suffix} ${st.label.toLowerCase()}`}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </div>

      {/* drifting line of type */}
      <div className="relative mt-28 md:mt-44">
        <motion.p
          style={{ x: quoteX }}
          aria-hidden
          className="display whitespace-nowrap text-[15vw] leading-none text-transparent [-webkit-text-stroke:1px_rgb(255_255_255/0.09)] md:text-[10vw]"
        >
          where science meets the soul —
        </motion.p>
        <Reveal className="relative mx-auto -mt-[6vw] max-w-[1400px] px-6 md:px-12">
          <blockquote className="ml-auto max-w-3xl">
            <p className="statement text-[1.85rem] md:text-[3.3rem]">
              “Medwell is a comforting hand, where <em>science meets the soul.</em>”
            </p>
          </blockquote>
        </Reveal>
      </div>

      {/* values as an editorial list, not cards */}
      <div className="mx-auto mt-28 max-w-[1400px] px-6 md:mt-40 md:px-12">
        <ol className="border-t border-white/10">
          {PHILOSOPHY.values.map((v, i) => (
            <Reveal
              as="li"
              key={v.title}
              delay={i * 0.06}
              className="group grid gap-3 border-b border-white/10 py-8 md:grid-cols-12 md:items-baseline md:gap-8 md:py-10"
            >
              <h3 className="display flex items-baseline gap-5 text-[1.7rem] transition-colors duration-500 group-hover:text-glow md:col-span-5 md:text-[2.75rem]">
                <span className="index-num text-sm tracking-normal md:text-base">{String(i + 1).padStart(2, '0')}</span>
                {v.title}
              </h3>
              <p className="max-w-xl leading-relaxed text-muted md:col-span-6 md:col-start-7">{v.desc}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
