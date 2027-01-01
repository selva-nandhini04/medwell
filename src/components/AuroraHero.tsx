import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, useScroll } from 'motion/react'
import { StaggerText } from './fx/Text'
import { Cta } from './fx/Cta'
import { usePrefersReducedMotion } from '../lib/hooks'

const EASE = [0.22, 1, 0.36, 1] as const

interface Scene {
  file: string
  label: string
  desc: string
  group: string
  alt: string
}

const SCENES: Scene[] = [
  {
    file: 'early-0.webp',
    label: 'A tiny beginning',
    desc: 'Every beautiful journey starts somewhere.',
    group: 'Beginning',
    alt: 'Watercolor illustration of an ovum',
  },
  {
    file: 'early-1.webp',
    label: 'A tiny beginning',
    desc: 'Every beautiful journey starts somewhere.',
    group: 'Beginning',
    alt: 'Watercolor illustration of fertilisation',
  },
  {
    file: 'preg-0.webp',
    label: 'Life takes shape',
    desc: 'A small beginning, a world of possibility.',
    group: 'Growing life',
    alt: 'Watercolor of a curled early embryo',
  },
  {
    file: 'preg-1.webp',
    label: 'Growing together',
    desc: 'With every passing day, a bond grows stronger.',
    group: 'Growing life',
    alt: 'Watercolor of a developing fetus',
  },
  {
    file: 'preg-3.webp',
    label: 'Waiting for you',
    desc: 'A mother’s quiet joy and anticipation.',
    group: 'Anticipation',
    alt: 'Watercolor of a full-term expectant mother gently cradling her prominent pregnancy bump',
  },
  {
    file: 'mother-embrace.webp',
    label: 'The first embrace',
    desc: 'A little life. A lifetime of love.',
    group: 'First embrace',
    alt: 'Smiling mother holding her newborn in both arms, close to her chest, with the baby wrapped in soft pista green muslin',
  },
]

const GROUPS = [
  { label: 'Beginning', at: 0, sceneIdx: 0 },
  { label: 'Growing life', at: 0.34, sceneIdx: 2 },
  { label: 'Anticipation', at: 0.67, sceneIdx: 4 },
  { label: 'First embrace', at: 1, sceneIdx: 5 },
] as const

// Normalized scene trigger points (0..1)
const SCENE_STOPS = [0, 0.16, 0.34, 0.51, 0.67, 0.84]
const PLAY_DURATION_MS = 16000

function sceneAtProgress(p: number) {
  for (let i = SCENE_STOPS.length - 1; i >= 0; i--) {
    if (p >= SCENE_STOPS[i]) return i
  }
  return 0
}

/**
 * Full-viewport-fitted home hero featuring:
 * - Split layout induced with Medwell's design tokens & frameless watercolor artwork
 * - Scroll-interactive progression OR manual Play/Pause autoplay
 * - No timestamp
 * - Full-width purple thread timeline replacing the slider, flowing down into the next section
 */
export function AuroraHero({ revealed = true }: { revealed?: boolean }) {
  const reduced = usePrefersReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)

  const [progress, setProgress] = useState(() => (reduced ? 1 : 0))
  const [playing, setPlaying] = useState(false)

  const progressRef = useRef(reduced ? 1 : 0)
  const playingRef = useRef(false)
  const manualOverrideRef = useRef(false)
  const rafRef = useRef(0)
  const lastRef = useRef(0)

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  })

  const active = useMemo(() => (reduced ? SCENES.length - 1 : sceneAtProgress(progress)), [progress, reduced])
  const current = SCENES[active]

  const stop = useCallback(() => {
    playingRef.current = false
    setPlaying(false)
    cancelAnimationFrame(rafRef.current)
    lastRef.current = 0
  }, [])

  const tick = useCallback((now: number) => {
    if (!playingRef.current) return
    if (lastRef.current) {
      const next = Math.min(1, progressRef.current + (now - lastRef.current) / PLAY_DURATION_MS)
      progressRef.current = next
      setProgress(next)
      if (next >= 1) {
        playingRef.current = false
        setPlaying(false)
        lastRef.current = 0
        return
      }
    }
    lastRef.current = now
    rafRef.current = requestAnimationFrame(tick)
  }, [])

  const start = useCallback(
    (reset = false) => {
      manualOverrideRef.current = true
      if (reset || progressRef.current >= 0.999) {
        progressRef.current = 0
        setProgress(0)
      }
      playingRef.current = true
      setPlaying(true)
      lastRef.current = 0
      cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(tick)
    },
    [tick],
  )

  // Drive progression smoothly with scroll when not playing manually
  useEffect(() => {
    if (reduced) return
    return scrollYProgress.on('change', (v) => {
      if (playingRef.current) return
      // Once user scrolls, scroll becomes the driver again
      manualOverrideRef.current = false
      const clamped = Math.max(0, Math.min(1, v))
      progressRef.current = clamped
      setProgress(clamped)
    })
  }, [scrollYProgress, reduced])

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current)
  }, [])

  // Preload sequence images
  useEffect(() => {
    SCENES.forEach((s) => {
      const im = new Image()
      im.src = `/img/hero-aurora/${s.file}`
    })
  }, [])

  const handleTogglePlay = () => {
    if (playing) {
      stop()
    } else {
      start(false)
    }
  }

  const handleReplay = () => {
    start(true)
  }

  const handleSkip = () => {
    stop()
    manualOverrideRef.current = true
    progressRef.current = 1
    setProgress(1)
  }

  const handleJump = (at: number) => {
    stop()
    manualOverrideRef.current = true
    progressRef.current = at
    setProgress(at)
  }

  const activeGroup = GROUPS.reduce<string>((acc, g) => (progress >= g.at - 0.04 ? g.label : acc), GROUPS[0].label)

  // Smooth organic wave path ending right at the First embrace dot (viewBox 0 0 1200 60)
  const wavePath = 'M 0 28 C 180 22, 340 34, 560 28 C 780 22, 980 34, 1196 28'

  return (
    <section
      id="home"
      ref={sectionRef}
      aria-label="Introduction"
      className="relative bg-ink-950 lg:h-[185svh]"
    >
      <div className="sticky top-0 flex h-svh flex-col justify-between overflow-hidden">
        {/* Subtle Medwell ambient radial wash */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(62% 56% at 74% 44%, rgba(235, 224, 250, 0.72) 0%, rgba(246, 243, 250, 0.45) 42%, #fbfaf8 82%)',
          }}
        />

        {/* Inner viewport container: carefully proportioned to fit 100% inside 100svh */}
        <div className="relative mx-auto flex h-full w-full max-w-[1400px] flex-col justify-between px-6 pt-[4.8rem] pb-3 md:px-12 md:pt-[5.1rem] md:pb-4">
          {/* Main split hero row */}
          <div className="grid min-h-0 flex-1 items-center gap-4 lg:grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)] lg:gap-12">
            {/* Left column: copy & actions */}
            <motion.div
              data-thread="hero-copy"
              initial={{ opacity: 0, y: 14 }}
              animate={revealed ? { opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
              transition={{ duration: 0.75, ease: EASE }}
              className="text-center lg:text-left"
            >
              <p className="kicker mb-2 justify-center md:mb-3 lg:justify-start">
                Medwell · Thanjavur
              </p>

              <StaggerText
                as="h1"
                animateOnMount
                delay={0.06}
                stagger={0.06}
                className="display text-[clamp(2.35rem,min(5vw,8.2svh),4.7rem)] leading-[1.02] tracking-[-0.025em] text-text"
                text={'The miracle\n*within.*'}
              />

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, delay: 0.28, ease: EASE }}
                className="mx-auto mt-3 max-w-[29rem] text-[clamp(0.92rem,min(1.4vw,2.2svh),1.12rem)] leading-[1.55] text-text/68 md:mt-4 lg:mx-0"
              >
                From a tiny beginning to the moment you hold your little one. Compassionate care for your journey into motherhood.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, delay: 0.4, ease: EASE }}
                className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 md:mt-6 lg:justify-start"
              >
                <Cta href="#appointment">Book an appointment</Cta>
                <a href="/services/" className="link-draw px-1 text-text/90">
                  Explore women&apos;s health
                </a>
              </motion.div>
            </motion.div>

            {/* Right column: frameless watercolor artwork + caption centered directly under the image */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.85, delay: 0.14, ease: EASE }}
              className="flex min-h-0 flex-col items-center justify-center lg:items-end"
            >
              <div className="flex flex-col items-center">
                <figure
                  aria-label="Illustrated journey from a tiny beginning to birth"
                  className="relative aspect-[1.06/1] h-[clamp(14rem,56svh,34rem)] max-w-full"
                >
                  {SCENES.map((s, i) => {
                    const isActive = i === active
                    return (
                      <img
                        key={s.file}
                        src={`/img/hero-aurora/${s.file}`}
                        alt={s.alt}
                        decoding="async"
                        aria-hidden={!isActive}
                        className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain"
                        style={{
                          opacity: isActive ? 1 : 0,
                          transform: isActive ? 'scale(1)' : 'scale(0.985)',
                          filter: isActive ? 'blur(0px)' : 'blur(1.5px)',
                          zIndex: isActive ? 2 : 1,
                          mixBlendMode: 'multiply',
                          transition: reduced
                            ? 'none'
                            : 'opacity 0.75s cubic-bezier(0.22,1,0.36,1), transform 0.75s cubic-bezier(0.22,1,0.36,1), filter 0.75s cubic-bezier(0.22,1,0.36,1)',
                        }}
                      />
                    )
                  })}
                </figure>

                <div className="mt-1.5 text-center" aria-live="off">
                  <p className="display text-[clamp(1rem,2.1svh,1.25rem)] font-semibold tracking-[-0.01em] text-brand">
                    {current.label}
                  </p>
                  <p className="mx-auto mt-0.5 max-w-[26rem] text-[clamp(0.82rem,1.65svh,0.95rem)] leading-snug text-text/62">
                    {current.desc}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Bottom thread timeline (replaces the old slider bar and curves down to the next section) */}
          <div data-thread="hero-stage" className="relative w-full shrink-0 pt-2">
            {/* Compact controls above the thread (no timestamp) */}
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label={playing ? 'Pause animation' : 'Play animation'}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-[#ffffff] px-3.5 text-[0.78rem] font-semibold text-brand shadow-[0_6px_16px_-12px_rgba(65,32,169,0.4)] transition hover:border-brand/40"
                >
                  <span aria-hidden className="text-[0.68rem]">
                    {playing ? '❚❚' : '▶'}
                  </span>
                  <span>{playing ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReplay}
                  className="px-1.5 text-[0.78rem] font-semibold text-brand/85 transition hover:text-brand"
                >
                  ↺ Replay
                </button>
                <button
                  type="button"
                  onClick={handleSkip}
                  className="px-1.5 text-[0.78rem] font-semibold text-brand/85 transition hover:text-brand"
                >
                  Skip
                </button>
              </div>
            </div>

            {/* Interactive twisted purple thread track */}
            <div className="relative h-12 w-full">
              <svg
                viewBox="0 0 1200 60"
                preserveAspectRatio="none"
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-[60px] w-full overflow-visible"
              >
                {/* Light grey dashed guide path */}
                <path
                  d={wavePath}
                  fill="none"
                  stroke="#d4d4d8"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                  strokeLinecap="round"
                />
                {/* Soft shadow under the filled thread */}
                <motion.path
                  d={wavePath}
                  fill="none"
                  stroke="rgba(33,18,80,0.12)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  initial={false}
                  animate={{ pathLength: progress }}
                  transition={{ duration: 0.1, ease: 'linear' }}
                  style={{ translateY: 2.5 }}
                />
                {/* Rich brand-purple filled thread */}
                <motion.path
                  d={wavePath}
                  fill="none"
                  stroke="#4a26b7"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  initial={false}
                  animate={{ pathLength: progress }}
                  transition={{ duration: 0.1, ease: 'linear' }}
                />
                {/* Twisted sheen highlight running along the thread */}
                <motion.path
                  d={wavePath}
                  fill="none"
                  stroke="rgba(168,132,245,0.65)"
                  strokeWidth="1.2"
                  strokeDasharray="4 7"
                  strokeLinecap="round"
                  initial={false}
                  animate={{ pathLength: progress }}
                  transition={{ duration: 0.1, ease: 'linear' }}
                />
              </svg>

              {/* Clickable milestone nodes placed along the thread */}
              <div className="relative z-10 flex h-full items-start justify-between pt-[18px]">
                {GROUPS.map((g, idx) => {
                  const reached = progress >= g.at - 0.03
                  const isCurrent = activeGroup === g.label
                  const alignClass =
                    idx === 0
                      ? 'items-start text-left'
                      : idx === GROUPS.length - 1
                        ? 'items-end text-right'
                        : 'items-center text-center'
                  return (
                    <button
                      key={g.label}
                      type="button"
                      onClick={() => handleJump(g.at)}
                      aria-label={`View ${g.label}`}
                      aria-pressed={isCurrent}
                      className={`group flex flex-col gap-1.5 focus-visible:outline-offset-4 ${alignClass}`}
                    >
                      <span
                        data-thread={idx === GROUPS.length - 1 ? 'hero-end' : undefined}
                        className={`block size-3.5 rounded-full border-2 transition-all duration-300 ${
                          isCurrent
                            ? 'scale-125 border-brand bg-brand shadow-[0_0_0_5px_rgba(123,53,238,0.18)]'
                            : reached
                              ? 'border-brand bg-[#a884f5]'
                              : 'border-[#d4d4d8] bg-[#ffffff] group-hover:border-brand/60'
                        }`}
                      />
                      <span
                        className={`text-[0.72rem] leading-none transition-colors sm:text-[0.78rem] ${
                          isCurrent
                            ? 'font-semibold text-brand'
                            : reached
                              ? 'font-medium text-text/78'
                              : 'font-medium text-text/48 group-hover:text-brand'
                        }`}
                      >
                        {g.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
