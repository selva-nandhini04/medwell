import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { TESTIMONIALS } from '../data/clinic'
import { Photo } from './fx/Photo'
import { Kicker, StaggerText } from './fx/Text'

const GBP_LINK = 'https://share.google/LUqcQX0NoHLg8Dkyf'

export function Stories() {
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const [paused, setPaused] = useState(false)
  const reduce = useReducedMotion()
  const n = TESTIMONIALS.length
  const go = (d: number) => {
    setDir(d)
    setI((v) => (v + d + n) % n)
  }

  useEffect(() => {
    if (paused || reduce) return
    const id = window.setTimeout(() => go(1), 8000)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, paused, reduce])

  const t = TESTIMONIALS[i]

  return (
    <section id="stories" className="relative overflow-hidden bg-ink-950 py-28 md:py-44">
      {/* a photograph that bleeds in from the right edge and melts into the night */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] lg:block">
        <Photo name="crimson" alt="" duo sizes="46vw" className="h-full w-full object-cover object-[60%_30%] opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink-950 via-transparent to-ink-950" />
      </div>
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-12">
        <div className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-7">
            <Kicker>Patient stories</Kicker>
            <StaggerText
              as="h2"
              className="display mt-6 text-[2.1rem] min-[400px]:text-[2.4rem] sm:text-6xl lg:text-[5rem]"
              text={'Journeys of hope\n*and healing.*'}
            />
          </div>
          <p className="relative self-end leading-relaxed text-muted md:col-span-4 md:col-start-9 lg:hidden">
            Nothing speaks louder than lived experiences. Here are a few reflections from the women who visit us.
          </p>
        </div>

        <div
          className="mt-16 grid gap-10 overflow-x-clip md:mt-24 md:grid-cols-12"
          onPointerEnter={() => setPaused(true)}
          onPointerLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          role="region"
          aria-roledescription="carousel"
          aria-label="Patient stories"
        >
          <div className="md:col-span-1">
            <span aria-hidden className="grad-text block font-sans text-8xl font-bold leading-[0.8] md:text-9xl">
              “
            </span>
          </div>
          <div className="relative min-h-[17rem] md:col-span-10 md:min-h-[15rem] lg:col-span-8" aria-live="polite">
            <AnimatePresence mode="wait" custom={dir}>
              <motion.figure
                key={i}
                custom={dir}
                initial={reduce ? { opacity: 0 } : { opacity: 0, x: dir * 40, filter: 'blur(10px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir * -40, filter: 'blur(10px)' }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${n}`}
              >
                <blockquote className="statement text-[1.45rem] sm:text-[1.9rem] lg:text-[2.6rem]">{t.quote}</blockquote>
                <figcaption className="mt-10 flex items-center gap-4">
                  <span
                    aria-hidden
                    className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet to-orchid text-sm font-bold uppercase text-ivory shadow-[0_8px_24px_-8px_rgb(214_92_246/0.7)]"
                  >
                    {t.name
                      .split(' ')
                      .map((w) => w[0])
                      .join('')}
                  </span>
                  <span>
                    <span className="block font-semibold uppercase tracking-[0.04em]">{t.name}</span>
                    <span className="block text-sm text-muted">{t.context}</span>
                  </span>
                </figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-6 border-t border-white/10 pt-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous story"
              className="orb orb--still h-12 w-12"
            >
              <ArrowLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next story"
              className="orb orb--still h-12 w-12"
            >
              <ArrowRight size={18} />
            </button>
            <div className="ml-4 flex gap-2" aria-hidden>
              {TESTIMONIALS.map((_, k) => (
                <span
                  key={k}
                  className={`h-[2px] rounded-full transition-all duration-700 ${k === i ? 'w-10 bg-gradient-to-r from-violet to-orchid' : 'w-5 bg-white/20'}`}
                />
              ))}
            </div>
          </div>
          <div className="flex flex-col items-start gap-1 text-sm text-muted sm:items-end">
            <a
              href={GBP_LINK}
              target="_blank"
              rel="noreferrer"
              className="link-draw text-text hover:text-glow"
            >
              Read our reviews on Google <ArrowUpRight size={15} aria-hidden />
            </a>
            <span className="text-xs text-muted/70">Stories as shared on medwell.co.in</span>
          </div>
        </div>
      </div>
    </section>
  )
}
