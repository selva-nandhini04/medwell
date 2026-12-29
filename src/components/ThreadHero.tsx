import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { StaggerText } from './fx/Text'
import { Cta } from './fx/Cta'
import { MILESTONE_INFO } from '../lib/thread/milestones'

const EASE = [0.22, 1, 0.36, 1] as const
const HEADLINE = 'Every beautiful *beginning*\ndeserves extraordinary *care.*'
const N = MILESTONE_INFO.length

function Icon({ id }: { id: (typeof MILESTONE_INFO)[number]['id'] }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  switch (id) {
    case 'beginning':
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <path d="M12 20v-8" />
          <path d="M12 12c0-4-3-6.5-7-6.5 0 4 3 6.5 7 6.5Z" />
          <path d="M12 13.5c0-3.2 2.6-5.5 6.5-5.5 0 3.2-2.6 5.5-6.5 5.5Z" />
        </svg>
      )
    case 'heartbeat':
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <path d="M3 12.5h4l2-4.5 3.2 9 2.4-6 1.4 1.5H21" />
        </svg>
      )
    case 'growth':
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <circle cx="12" cy="12" r="8" />
          <path d="M9 10.2h.01M15 10.2h.01" strokeWidth={2.4} />
          <path d="M9 14c1.6 1.6 4.4 1.6 6 0" />
          <path d="M12 4c1 1.2 1 2.4 0 3" />
        </svg>
      )
    case 'movement':
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <path d="M8.5 13.5c-1.8-.4-2.8-2.4-2.5-5 .3-2.4 1.6-4 3.1-3.8 1.6.2 2.2 2.3 1.9 4.7-.3 2.5-1.1 4.4-2.5 4.1Z" />
          <path d="M7.4 16.5c.3-1.2 1.6-1.7 2.6-1.2.9.5 1 1.8.2 2.6-.9.9-3.2.2-2.8-1.4Z" />
          <path d="M15.5 10.5c1.8-.4 2.8-2.4 2.5-5" opacity={0.55} />
          <path d="M16.6 13.5c-.3-1.2-1.6-1.7-2.6-1.2" opacity={0.55} />
        </svg>
      )
    case 'birth':
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <path d="M12 19.5s-7-4.3-7-9.4A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.1c0 5.1-7 9.4-7 9.4Z" />
        </svg>
      )
    case 'motherhood':
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <path d="M12 12.5s-4-2.4-4-5.2A2.2 2.2 0 0 1 12 6a2.2 2.2 0 0 1 4 1.3c0 2.8-4 5.2-4 5.2Z" />
          <path d="M3.5 13.5c2.5 0 4.5 2.4 8.5 6 4-3.6 6-6 8.5-6" />
        </svg>
      )
  }
}

/**
 * The home page's opening. The Living Thread (see ThreadStory) first forms the Medwell logo here,
 * which rises to its place in the bar; the words come in after it, and the thread runs on along
 * the line at the foot of the screen. Scrolling then lays the six milestones of a pregnancy on
 * that line, one after another: the thread rises, goes once round in a loop, the milestone's icon
 * appears in it, and its picture and words take the place of the headline above.
 */
export function ThreadHero({ revealed }: { revealed: boolean }) {
  // how far the milestones are laid (0..N), from the thread
  const [prog, setProg] = useState(0)
  useEffect(() => {
    const on = (e: Event) => setProg((e as CustomEvent<number>).detail)
    window.addEventListener('medwell:milestone', on)
    return () => window.removeEventListener('medwell:milestone', on)
  }, [])
  const active = prog < 0.04 ? -1 : Math.min(N - 1, Math.ceil(prog - 0.04) - 1)
  const m = active >= 0 ? MILESTONE_INFO[active] : null

  return (
    <section id="home" aria-label="Introduction" className="relative overflow-hidden bg-ink-950">
      <div
        aria-hidden
        className="absolute inset-0"
        style={{ background: 'radial-gradient(90% 65% at 72% 78%, #f1ebf9 0%, #f6f3fa 42%, #fbfaf8 82%)' }}
      />
      <div className="relative mx-auto flex min-h-svh max-w-[1400px] flex-col px-6 pb-4 pt-[calc(5.5rem+2.5vh)] wide:px-12 wide:pb-5 wide:pt-[calc(5.75rem+4vh)]">
        <motion.div
          data-thread="hero-copy"
          animate={{ opacity: m ? 0 : 1, y: m ? -16 : 0 }}
          transition={{ duration: 0.7, ease: EASE }}
          className={`mx-auto max-w-[72rem] text-center ${m ? 'pointer-events-none' : ''}`}
        >
          <motion.p
            initial={{ opacity: 0 }}
            animate={revealed ? { opacity: 1 } : {}}
            transition={{ duration: 1, delay: 0.05 }}
            className="kicker mb-[clamp(0.8rem,2.6vh,1.6rem)]"
          >
            Women's Speciality Clinic · Thanjavur
          </motion.p>
          {revealed ? (
            <StaggerText as="h1" animateOnMount delay={0.12} stagger={0.07} className="display t-hero" text={HEADLINE} />
          ) : (
            // until then, a stand-in set in exactly the same lines, so nothing moves when it comes
            <h1 className="display t-hero opacity-0" aria-label={HEADLINE.replace(/\*/g, '').replace(/\n/g, ' ')}>
              {HEADLINE.split('\n').map((line) => (
                <span key={line} aria-hidden className="block">
                  {line.split(/(\*[^*]+\*)/g).map((part, i) =>
                    part.startsWith('*') ? (
                      <em key={i} className="stroke-text">
                        {part.slice(1, -1)}
                      </em>
                    ) : (
                      <span key={i}>{part}</span>
                    ),
                  )}
                </span>
              ))}
            </h1>
          )}
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={revealed ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 1, delay: 0.75, ease: EASE }}
            className="mx-auto mt-[clamp(0.9rem,2.8vh,1.75rem)] max-w-[30rem] text-[clamp(0.95rem,2.1vh,1.06rem)] leading-relaxed text-text/70 md:max-w-none md:whitespace-nowrap md:text-[clamp(1.05rem,2.3vh,1.25rem)]"
          >
            Compassionate women's healthcare, guided by expertise and dedicated to every stage of your journey.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={revealed ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 1, delay: 0.9, ease: EASE }}
            className="mt-[clamp(1.1rem,3.6vh,2.5rem)] flex flex-wrap items-center justify-center gap-x-6 gap-y-3"
          >
            <Cta href="#appointment">Book an appointment</Cta>
            <a href="/services/" className="link-draw px-2 text-text/90">
              Explore our care
            </a>
          </motion.div>
        </motion.div>

        {/* the milestone being laid: its picture and words, in the headline's place */}
        <div aria-live="polite" className="pointer-events-none absolute inset-x-6 top-[calc(5rem+1.5vh)] bottom-[clamp(9.5rem,24svh,13.5rem)] wide:inset-x-12">
          <AnimatePresence mode="popLayout">
            {m && (
              <motion.div
                key={m.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6, ease: EASE }}
                className="grid h-full grid-rows-[minmax(0,1fr)_auto] items-center gap-4 md:grid-cols-12 md:grid-rows-1 md:gap-10"
              >
                <motion.div
                  initial={{ scale: 1.04, x: -12 }}
                  animate={{ scale: 1, x: 0 }}
                  transition={{ duration: 1.1, ease: EASE }}
                  className="relative h-full min-h-0 md:col-span-6"
                >
                  <img
                    src={m.img}
                    alt={m.alt}
                    className="absolute inset-0 h-full w-full object-contain [mask-image:radial-gradient(closest-side,#000_48%,transparent_96%)]"
                  />
                </motion.div>
                <div className="relative md:col-span-5 md:col-start-8">
                  <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1, ease: EASE }} className="text-[0.7rem] font-semibold tracking-[0.22em] text-brand uppercase">
                    <span className="tabular-nums">{String(active + 1).padStart(2, '0')}</span>
                    <span className="text-text/35"> / {String(N).padStart(2, '0')}</span> · {m.when}
                  </motion.p>
                  <motion.h2 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.16, ease: EASE }} className="mt-3 text-[clamp(1.6rem,min(3.4vw,5.4svh),3rem)] leading-[1.06] font-semibold">
                    {m.title}
                  </motion.h2>
                  <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.24, ease: EASE }} className="mt-4 max-w-[34rem] text-[clamp(0.95rem,2.2svh,1.12rem)] leading-relaxed text-text/70 max-md:line-clamp-3">
                    {m.body}
                  </motion.p>
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, delay: 0.34 }} className="mt-5 hidden border-l-2 border-brand pl-4 text-sm text-text/75 md:block">
                    {m.tags}
                  </motion.p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* where the thread runs: its line lies near the foot of this space; each milestone the
            visitor scrolls to is laid on it as a loop of the thread, its icon then shown inside,
            with its name under it (all placed by ThreadStory) */}
        <div data-thread="hero-stage" aria-hidden className="relative mt-[clamp(0.75rem,2.5vh,2rem)] min-h-[14rem] flex-1">
          {MILESTONE_INFO.map((s, i) => (
            <div
              key={s.id}
              data-stage-img={i}
              className="pointer-events-none absolute left-0 top-0 grid select-none place-items-center"
              style={{ opacity: 0, visibility: 'hidden', zIndex: 40 }}
            >
              <span
                className={`grid size-[72%] place-items-center rounded-full transition-all duration-700 ${
                  i === active
                    ? 'bg-brand text-[#fff] shadow-[0_0_0_7px_rgba(123,53,238,0.14),0_0_34px_10px_rgba(123,53,238,0.42)]'
                    : 'bg-[#f1ebfb] text-brand shadow-[0_6px_16px_-6px_rgba(65,32,169,0.35)]'
                }`}
              >
                <span className="size-[56%]">
                  <Icon id={s.id} />
                </span>
              </span>
            </div>
          ))}
          {MILESTONE_INFO.map((s, i) => (
            <p
              key={s.id}
              data-stage-caption={i}
              className="pointer-events-none absolute left-0 top-0 whitespace-nowrap text-center"
              style={{ opacity: 0, visibility: 'hidden' }}
            >
              <span className={`block text-[0.78rem] transition-colors duration-500 max-md:text-[0.55rem] ${i === active ? 'font-semibold text-brand' : 'text-text/55'}`}>{s.label}</span>
            </p>
          ))}
        </div>
      </div>
    </section>
  )
}
