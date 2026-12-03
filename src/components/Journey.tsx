import { motion, useScroll, useTransform, type MotionValue } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { JourneyEngine } from '../lib/journey/engine'
import { detectTier, usePrefersReducedMotion } from '../lib/hooks'
import { loadSources, SOURCES } from '../lib/journey/sources'
import { PHILOSOPHY } from '../data/clinic'
import { StaggerText } from './fx/Text'
import { Cta } from './fx/Cta'

/** Fades a block in and out over four progress stops, with a soft blur and rise. */
function Scene({
  p,
  at,
  className,
  children,
}: {
  p: MotionValue<number>
  at: [number, number, number, number]
  className: string
  children: ReactNode
}) {
  const opacity = useTransform(p, at, [0, 1, 1, 0])
  const y = useTransform(p, at, [40, 0, 0, -40])
  const blur = useTransform(p, at, [12, 0, 0, 10])
  const filter = useTransform(blur, (b) => `blur(${b}px)`)
  const visibility = useTransform(opacity, (o) => (o < 0.01 ? 'hidden' : 'visible'))
  return (
    <motion.div style={{ opacity, y, filter, visibility }} className={className}>
      {children}
    </motion.div>
  )
}

export function Journey({ ready }: { ready: boolean }) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const mother = useRef<HTMLDivElement>(null)
  const halo = useRef<HTMLDivElement>(null)
  const womb = useRef<HTMLDivElement>(null)
  const engine = useRef<JourneyEngine | null>(null)
  const readyRef = useRef(false)
  const reduced = usePrefersReducedMotion()

  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start start', 'end end'] })

  useEffect(() => {
    if (!canvas.current || !mother.current || !halo.current || !womb.current || !wrap.current) return
    let cancelled = false
    let e: JourneyEngine | null = null
    let io: IntersectionObserver | null = null
    const onVis = () => e?.setActive(!document.hidden && wrap.current!.getBoundingClientRect().bottom > 0)
    loadSources().then((sources) => {
      if (cancelled || !canvas.current || !mother.current || !halo.current || !womb.current || !wrap.current) return
      e = new JourneyEngine(
        { canvas: canvas.current, mother: mother.current, halo: halo.current, womb: womb.current },
        { getProgress: () => scrollYProgress.get(), reducedMotion: reduced, tier: detectTier(), sources },
      )
      engine.current = e
      io = new IntersectionObserver(([entry]) => e?.setActive(entry.isIntersecting), { threshold: 0 })
      io.observe(wrap.current)
      document.addEventListener('visibilitychange', onVis)
      if (readyRef.current) e.beginIntro()
    })
    return () => {
      cancelled = true
      io?.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      e?.dispose()
      engine.current = null
    }
  }, [reduced, scrollYProgress])

  useEffect(() => {
    readyRef.current = ready
    if (ready) engine.current?.beginIntro()
  }, [ready, reduced])

  // hero copy leaves as the journey begins
  const heroOpacity = useTransform(scrollYProgress, [0, 0.025, 0.09], [1, 1, 0])
  const heroY = useTransform(scrollYProgress, [0, 0.09], [0, -60])
  const heroBlur = useTransform(scrollYProgress, [0.02, 0.09], ['blur(0px)', 'blur(10px)'])
  const heroPointer = useTransform(heroOpacity, (o) => (o > 0.4 ? 'auto' : 'none'))
  const cueOpacity = useTransform(scrollYProgress, [0, 0.03], [1, 0])
  // the atmosphere warms around the womb in the connection scene
  const atmos = useTransform(scrollYProgress, [0.5, 0.7, 0.95], [0, 1, 0.3])
  const stageFade = useTransform(scrollYProgress, [0.9, 1], [1, 0.25])

  return (
    <section id="home" ref={wrap} aria-label="Introduction" className="relative h-[520svh] md:h-[640svh]">
      <div className="sticky top-0 h-svh w-full overflow-hidden bg-ink-950">
        {/* atmosphere */}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(120% 80% at 75% 45%, rgba(40,17,62,0.9) 0%, rgba(24,15,39,0.6) 40%, rgba(16,9,27,1) 75%)',
          }}
        />
        <motion.div
          aria-hidden
          style={{ opacity: atmos }}
          className="absolute inset-0"
        >
          <div
            className="absolute inset-0"
            style={{ background: 'radial-gradient(50% 55% at 50% 52%, rgba(113,55,165,0.22), transparent 70%)' }}
          />
        </motion.div>

        <motion.div aria-hidden style={{ opacity: stageFade }} className="absolute inset-0">
          {/* the mother: a soft violet aura beneath her particles (the engine sizes this box) */}
          <div ref={mother} className="pointer-events-none absolute left-0 top-0 opacity-0 will-change-transform">
            <img src={SOURCES.motherGlow} alt="" className="h-full w-full opacity-25 mix-blend-screen" draggable={false} />
          </div>

          {/* womb illumination + fetus halo */}
          <div
            ref={womb}
            className="pointer-events-none absolute left-0 top-0 rounded-full opacity-0 mix-blend-screen will-change-transform"
            style={{
              background:
                'radial-gradient(circle, rgba(230,212,251,0.32) 0%, rgba(198,160,242,0.2) 14%, rgba(113,55,165,0.14) 34%, transparent 62%)',
            }}
          />
          <div
            ref={halo}
            className="pointer-events-none absolute left-0 top-0 rounded-full opacity-0 will-change-transform"
            style={{ background: 'radial-gradient(circle, rgba(113,55,165,0.28) 0%, rgba(40,17,62,0.15) 40%, transparent 68%)' }}
          />

          <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
        </motion.div>

        <div aria-hidden className="scanlines pointer-events-none absolute inset-0" />
        <div aria-hidden className="grain pointer-events-none absolute inset-0" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(140% 100% at 50% 50%, transparent 55%, rgba(8,4,14,0.75) 100%)' }}
        />

        {/* ---------- HERO ---------- */}
        <motion.div
          style={{ opacity: heroOpacity, y: heroY, filter: heroBlur, pointerEvents: heroPointer }}
          className="absolute inset-0 mx-auto flex max-w-[1400px] flex-col justify-start px-6 pt-28 md:justify-center md:px-12 md:pt-0 [@media(max-height:520px)]:justify-start [@media(max-height:520px)]:pt-[4.6rem]"
        >
          <div className="max-w-[48rem]">
            <motion.p
              initial={{ opacity: 0 }}
              animate={ready ? { opacity: 1 } : {}}
              transition={{ duration: 1.2, delay: 0.1 }}
              className="kicker mb-6 md:mb-8 [@media(max-height:520px)]:mb-3"
            >
              Women's Speciality Clinic · Thanjavur
            </motion.p>
            {ready && (
              <StaggerText
                as="h1"
                animateOnMount
                delay={0.25}
                stagger={0.07}
                className="display text-[3rem] sm:text-7xl lg:text-[5rem] xl:text-[5.8rem] [@media(max-height:520px)]:text-[2.2rem]"
                text={'Every Beautiful\n*Beginning* Deserves\nExtraordinary *Care.*'}
              />
            )}
            {!ready && (
              <h1 className="display text-[3rem] opacity-0 sm:text-7xl lg:text-[5rem] xl:text-[5.8rem]">
                Every Beautiful Beginning Deserves Extraordinary Care.
              </h1>
            )}
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={ready ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 1, delay: 1.1, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 max-w-[30rem] text-base leading-relaxed text-muted md:mt-8 md:text-lg [@media(max-height:520px)]:hidden"
            >
              Compassionate women's healthcare, guided by expertise and dedicated to every stage of your journey.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={ready ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 1, delay: 1.3, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 flex flex-wrap items-center gap-6 md:mt-12 [@media(max-height:520px)]:mt-5"
            >
              <Cta href="#appointment">Book an appointment</Cta>
              <a href="#services" className="link-draw px-2 text-text/90">
                Explore our care
              </a>
            </motion.div>
          </div>
        </motion.div>

        {/* scroll cue */}
        <motion.div
          style={{ opacity: cueOpacity }}
          className="pointer-events-none absolute bottom-7 left-1/2 hidden -translate-x-1/2 md:flex flex-col items-center gap-3 text-muted [@media(max-height:520px)]:!hidden"
          aria-hidden
        >
          <span className="accent text-sm">scroll to begin</span>
          <span className="relative h-10 w-px overflow-hidden bg-white/10">
            <motion.span
              className="absolute left-0 top-0 h-4 w-px bg-glow"
              animate={reduced ? {} : { y: [-16, 40] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            />
          </span>
        </motion.div>

        {/* ---------- SCENE 2: a journey begins ---------- */}
        <Scene
          p={scrollYProgress}
          at={[0.14, 0.19, 0.28, 0.32]}
          className="absolute inset-x-0 top-24 mx-auto flex max-w-[1400px] px-6 md:inset-y-0 md:top-0 md:items-center md:justify-end md:px-12"
        >
          <div className="max-w-[34rem] md:pr-[2vw]">
            <p className="kicker mb-5">The beginning</p>
            <h2 className="display text-[2.4rem] sm:text-6xl lg:text-[4.2rem] [@media(max-height:520px)]:max-w-[22rem] [@media(max-height:520px)]:text-[1.9rem]">
              Every journey begins with a <em className="accent text-glow">little wonder.</em>
            </h2>
            <p className="mt-6 max-w-md text-[0.95rem] leading-relaxed text-muted md:text-base [@media(max-height:520px)]:hidden">{PHILOSOPHY.origin}</p>
          </div>
        </Scene>

        {/* ---------- SCENE 3: the mother ---------- */}
        <Scene
          p={scrollYProgress}
          at={[0.36, 0.41, 0.5, 0.55]}
          className="absolute inset-x-0 top-24 mx-auto max-w-[1400px] px-6 md:bottom-[14vh] md:top-auto md:px-12"
        >
          <div className="max-w-[22rem]">
            <p className="kicker mb-4">Becoming</p>
            <p className="accent text-2xl leading-snug text-text md:text-[2rem] [@media(max-height:520px)]:text-xl">
              “Pregnancy is not just a medical event. It is a profound human transformation.”
            </p>
          </div>
        </Scene>

        {/* ---------- SCENE 4: the connection ---------- */}
        <Scene
          p={scrollYProgress}
          at={[0.62, 0.68, 0.82, 0.88]}
          className="absolute inset-x-0 top-20 mx-auto flex max-w-[1400px] px-6 md:inset-y-0 md:top-0 md:items-end md:pb-[12vh] md:px-12"
        >
          <h2 className="display max-w-[32rem] text-[2.3rem] sm:text-6xl lg:text-[4rem] [@media(max-height:520px)]:max-w-[22rem] [@media(max-height:520px)]:text-[1.9rem]">
            Some journeys change everything.
            <em className="accent mt-2 block text-glow">We’re here for every moment.</em>
          </h2>
        </Scene>

        {/* bridge into the page below */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-40"
          style={{ background: 'linear-gradient(to bottom, transparent, rgba(16,9,27,0.9))' }}
        />
      </div>
    </section>
  )
}
