import { motion } from 'motion/react'
import { StaggerText } from './fx/Text'
import { Cta } from './fx/Cta'
import { STAGES } from '../lib/thread/stages'

const EASE = [0.22, 1, 0.36, 1] as const
const HEADLINE = 'Every beautiful *beginning*\ndeserves extraordinary *care.*'

/**
 * The home page's opening. The Living Thread (see ThreadStory) first forms the Medwell logo
 * here, which then rises to its place in the bar; the words come in after it, and the thread
 * runs on along the line at the foot of the screen. Scrolling there lays, one after another, the
 * stages from a first cell to a baby: each traced by the thread, then filled with its picture.
 */
export function ThreadHero({ revealed }: { revealed: boolean }) {
  return (
    <section id="home" aria-label="Introduction" className="relative overflow-hidden bg-ink-950">
      <div
        aria-hidden
        className="absolute inset-0"
        style={{ background: 'radial-gradient(90% 65% at 72% 78%, #f1ebf9 0%, #f6f3fa 42%, #fbfaf8 82%)' }}
      />
      <div className="relative mx-auto flex min-h-svh max-w-[1400px] flex-col px-6 pb-4 pt-[calc(5.5rem+2.5vh)] wide:px-12 wide:pb-5 wide:pt-[calc(5.75rem+4vh)]">
        <div data-thread="hero-copy" className="mx-auto max-w-[72rem] text-center">
          <motion.p
            initial={{ opacity: 0 }}
            animate={revealed ? { opacity: 1 } : {}}
            transition={{ duration: 1, delay: 0.05 }}
            className="kicker mb-[clamp(0.8rem,2.6vh,1.6rem)]"
          >
            Women's Speciality Clinic · Thanjavur
          </motion.p>
          {revealed ? (
            <StaggerText
              as="h1"
              animateOnMount
              delay={0.12}
              stagger={0.07}
              className="display t-hero"
              text={HEADLINE}
            />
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
            className="mx-auto mt-[clamp(0.9rem,2.8vh,1.75rem)] max-w-[30rem] text-[clamp(0.95rem,2.1vh,1.06rem)] md:max-w-none md:whitespace-nowrap md:text-[clamp(1.05rem,2.3vh,1.25rem)] leading-relaxed text-text/70"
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
        </div>

        {/* where the thread runs: its line lies near the foot of this space, the stages it lays as
            the visitor scrolls stand on the line, each filled with its picture once its outline is
            laid, with its caption under it (all placed by ThreadStory) */}
        <div data-thread="hero-stage" aria-hidden className="relative mt-[clamp(0.75rem,2.5vh,2rem)] min-h-[14rem] flex-1">
          {STAGES.map((s, i) => (
            <img
              key={s.src}
              data-stage-img={i}
              src={s.src}
              alt=""
              decoding="async"
              className="pointer-events-none absolute left-0 top-0 max-w-none select-none"
              style={{
                opacity: 0,
                visibility: 'hidden',
                zIndex: 40,
                // a soft lift off the page, tinted with the brand purple so it sits in the light theme
                filter: 'drop-shadow(0 10px 14px rgba(65, 32, 169, 0.16)) drop-shadow(0 2px 3px rgba(60, 30, 40, 0.18))',
              }}
            />
          ))}
          {STAGES.map((s, i) => (
            <p
              key={s.when}
              data-stage-caption={i}
              className="pointer-events-none absolute left-0 top-0 whitespace-nowrap text-center"
              style={{ opacity: 0, visibility: 'hidden' }}
            >
              <span className="label block max-md:text-[0.52rem] max-md:tracking-normal">{s.when}</span>
              <span className="display mt-0.5 block text-nowrap text-[1.2rem] italic leading-tight text-brand max-md:hidden">{s.label}</span>
            </p>
          ))}
        </div>
      </div>
    </section>
  )
}
