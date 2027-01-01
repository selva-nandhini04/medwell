import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { LIFE_STAGES } from '../data/clinic'
import { Kicker, StaggerText } from './fx/Text'

const IMAGES = [
  { src: '/img/watercolor/stage-blossom.webp', alt: 'A young woman reading peacefully' },
  { src: '/img/watercolor/stage-flourishing.webp', alt: 'Parents smiling together with their newborn' },
  { src: '/img/watercolor/stage-wisdom.webp', alt: 'A smiling older woman reading a book' },
]

const opening = (story: string) => {
  const m = story.match(/^.*?[.!?](?=\s|$)/)
  return (m ? m[0] : story).trim()
}

const EASE = [0.22, 1, 0.36, 1] as const

/**
 * Interactive Life Stages showcase:
 * - Centered header + React Bits–inspired sliding `layoutId` pill selector
 * - Split editorial bento card (left) + smooth hover/click expanding photo accordion (right)
 * - Fits cleanly inside one viewport with no forced 300vh scroll pin
 */
export function LifeStages() {
  const [active, setActive] = useState(0)
  const reduce = useReducedMotion()
  const s = LIFE_STAGES[active]
  const [first, ...rest] = s.title.split(' ')

  return (
    <section
      aria-labelledby="stages-title"
      className="relative overflow-hidden bg-ink-950 py-14 md:py-20"
    >
      {/* Soft ambient lavender backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 50% at 72% 48%, rgba(235, 224, 250, 0.55) 0%, rgba(246, 243, 250, 0.25) 48%, transparent 78%)',
        }}
      />

      <div className="relative mx-auto max-w-[1320px] px-6 md:px-12">
        {/* Header + sliding pill switcher */}
        <div className="mx-auto max-w-3xl text-center [&_.kicker]:justify-center">
          <Kicker>Life stages</Kicker>
          <StaggerText
            as="h2"
            className="display mt-3 text-[2rem] min-[400px]:text-[2.2rem] sm:text-[2.7rem] lg:text-[3.3rem]"
            text={'Specialised care for *every life stage.*'}
          />
          <span id="stages-title" className="sr-only">
            Life stages
          </span>

          {/* Sliding layoutId pill tabs */}
          <div
            role="tablist"
            aria-label="Life stage selector"
            className="mx-auto mt-6 inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-line bg-[#ffffff] p-1.5 shadow-[0_14px_34px_-22px_rgba(65,32,169,0.3)]"
          >
            {LIFE_STAGES.map((st, i) => {
              const on = i === active
              return (
                <button
                  key={st.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setActive(i)}
                  className={`relative rounded-full px-4 py-2 text-[0.82rem] font-medium transition-colors duration-300 sm:px-5 sm:text-[0.88rem] ${
                    on ? 'text-[#ffffff]' : 'text-text/65 hover:text-brand'
                  }`}
                >
                  {on && (
                    <motion.span
                      layoutId="life-stage-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#4120a9] to-[#7b35ee] shadow-[0_8px_20px_-8px_rgba(65,32,169,0.65)]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2">
                    <span className="text-[0.72rem] tabular-nums opacity-75">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span>{st.title}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Main split bento layout */}
        <div className="mt-10 grid items-stretch gap-6 lg:mt-12 lg:grid-cols-12 lg:gap-8">
          {/* Left: elevated editorial story card */}
          <div className="order-2 lg:order-1 lg:col-span-6" aria-live="polite">
            <div className="glass flex h-full flex-col justify-between overflow-hidden rounded-[1.75rem] border border-brand/10 p-6 sm:p-8">
              <AnimatePresence mode="wait" initial={false}>
                <motion.article
                  key={s.id}
                  initial={reduce ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.36, ease: EASE }}
                  className="flex h-full flex-col"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-plum/80 px-3 py-1 text-[0.72rem] font-semibold tracking-[0.06em] text-brand uppercase">
                      {s.span}
                    </span>
                    <span className="text-xs font-medium tabular-nums text-muted">
                      Stage {String(active + 1).padStart(2, '0')} / {String(LIFE_STAGES.length).padStart(2, '0')}
                    </span>
                  </div>

                  <h3 className="display mt-4 text-[1.95rem] leading-[1.08] sm:text-[2.35rem]">
                    {first} <em className="accent grad-text">{rest.join(' ')}</em>
                  </h3>

                  {/* Tamil reassurance note */}
                  <p
                    lang="ta"
                    className="mt-3.5 rounded-2xl bg-[#f5f1fc] px-4 py-2.5 text-[0.98rem] leading-relaxed text-brand/90"
                  >
                    {s.tamil}
                  </p>

                  {/* Story quote */}
                  <blockquote className="mt-5 border-l-2 border-brand/35 pl-4 text-[0.98rem] italic leading-relaxed text-text/78">
                    “{opening(s.story)}”
                  </blockquote>

                  {/* Promise & 2x2 highlight mini-cards */}
                  <p className="mt-5 text-[0.9rem] font-semibold text-text">
                    {s.promise}
                  </p>
                  <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    {s.bullets.slice(0, 4).map((b) => (
                      <li
                        key={b}
                        className="flex items-start gap-2.5 rounded-xl border border-line bg-[#fbfaf8] p-3 text-[0.86rem] leading-snug text-text/80"
                      >
                        <span
                          aria-hidden
                          className="mt-[0.42em] size-1.5 shrink-0 rounded-full bg-brand"
                        />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Footer sign-off & action */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
                    <p className="text-[0.9rem] font-semibold text-brand">{s.sign}</p>
                    <a
                      href="#appointment"
                      className="inline-flex items-center gap-1.5 text-[0.84rem] font-semibold text-text/85 transition-colors hover:text-brand"
                    >
                      Book a visit <ArrowUpRight size={15} aria-hidden />
                    </a>
                  </div>
                </motion.article>
              </AnimatePresence>
            </div>
          </div>

          {/* Right: hover/click expanding photo accordion */}
          <div className="order-1 flex h-[24rem] flex-col gap-2.5 sm:h-[27rem] lg:order-2 lg:col-span-6 lg:h-auto lg:min-h-[31rem] lg:flex-row lg:gap-3">
            {LIFE_STAGES.map((st, i) => {
              const on = i === active
              return (
                <motion.button
                  key={st.id}
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  animate={{ flexGrow: on ? 5.2 : 1 }}
                  transition={{ duration: reduce ? 0 : 0.6, ease: EASE }}
                  className={`group relative min-h-0 min-w-0 basis-0 overflow-hidden rounded-[1.75rem] text-left outline-none ring-brand/60 transition-shadow duration-500 focus-visible:ring-2 ${
                    on ? 'shadow-[0_26px_60px_-28px_rgba(65,32,169,0.45)]' : 'shadow-sm'
                  }`}
                >
                  <img
                    src={IMAGES[i].src}
                    alt={IMAGES[i].alt}
                    loading="lazy"
                    className={`absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      on ? 'scale-100' : 'scale-110'
                    }`}
                  />
                  <span
                    aria-hidden
                    className={`absolute inset-0 transition-all duration-500 ${
                      on
                        ? 'bg-gradient-to-t from-[#190c3b]/80 via-[#190c3b]/15 to-transparent'
                        : 'bg-[#190c3b]/42 group-hover:bg-[#190c3b]/30'
                    }`}
                  />

                  {/* Expanded bottom title */}
                  <span
                    className={`absolute bottom-5 left-5 right-5 transition-all duration-400 ${
                      on ? 'translate-y-0 opacity-100 delay-150' : 'translate-y-2 opacity-0'
                    }`}
                    style={{ color: '#fff' }}
                  >
                    <span
                      className="block text-[0.7rem] font-semibold tracking-[0.14em] uppercase"
                      style={{ color: 'rgba(220,204,255,0.9)' }}
                    >
                      {st.span}
                    </span>
                    <span
                      className="display mt-1 block text-[1.5rem] font-semibold sm:text-[1.75rem]"
                      style={{ color: '#fff' }}
                    >
                      {st.title}
                    </span>
                  </span>

                  {/* Vertical strip label when collapsed */}
                  <span
                    aria-hidden
                    className={`absolute left-5 top-1/2 -translate-y-1/2 whitespace-nowrap text-[0.95rem] font-medium transition-opacity duration-300 lg:bottom-6 lg:left-1/2 lg:top-auto lg:-translate-x-1/2 lg:translate-y-0 lg:rotate-180 lg:[writing-mode:vertical-rl] ${
                      on ? 'opacity-0' : 'opacity-100'
                    }`}
                    style={{ color: '#fff' }}
                  >
                    {st.title}
                  </span>
                </motion.button>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
