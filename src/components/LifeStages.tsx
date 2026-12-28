import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react'
import { useRef, useState } from 'react'
import { LIFE_STAGES } from '../data/clinic'
import { Photo } from './fx/Photo'
import { Kicker, StaggerText } from './fx/Text'

const IMAGES = [
  { name: 'young-woman', alt: 'A young woman learning about her reproductive health' },
  { name: 'hands-navy', alt: 'Hands resting on a pregnant belly' },
  { name: 'wisdom', alt: 'A smiling woman in midlife, holding a yoga mat' },
]

/** the first sentence of each story: enough to set the scene in a split layout */
const opening = (story: string) => {
  const m = story.match(/^.*?[.!?](?=\s|$)/)
  return (m ? m[0] : story).trim()
}

const EASE = [0.65, 0, 0.35, 1] as const

/**
 * A split section: the chosen stage's story on one side, and on the other a photo accordion of the
 * three stages; choosing a photograph (tap or keyboard) widens it and turns the story.
 * On wide screens the section holds still while the wheel turns through all three stages, one
 * screen of scroll each, and lets the page go on only after the last.
 */
export function LifeStages() {
  const [active, setActive] = useState(0)
  const reduce = useReducedMotion()
  const track = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] })
  const pinned = () => window.matchMedia('(min-width: 1024px)').matches
  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    if (!pinned()) return
    const n = LIFE_STAGES.length
    setActive(Math.min(n - 1, Math.max(0, Math.floor(p * n))))
  })
  // on wide screens a stage is a place in the scroll: choosing one goes there
  const choose = (i: number) => {
    const el = track.current
    if (!el || !pinned()) return setActive(i)
    const top = el.getBoundingClientRect().top + window.scrollY
    const span = el.offsetHeight - window.innerHeight
    window.scrollTo({ top: top + span * ((i + 0.5) / LIFE_STAGES.length), behavior: reduce ? 'auto' : 'smooth' })
  }
  const s = LIFE_STAGES[active]
  const [first, ...rest] = s.title.split(' ')

  return (
    <section aria-labelledby="stages-title" className="relative bg-ink-950">
      {/* one screen of scroll per stage on wide screens, the view held still across them */}
      <div ref={track} className="relative lg:h-[300vh]">
      <div className="mx-auto max-w-[1240px] px-6 py-20 md:px-12 md:py-28 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:justify-center lg:py-0 lg:pt-[72px]">
        <div className="mx-auto mb-8 max-w-3xl text-center md:mb-10 [&_.kicker]:justify-center">
          <Kicker>Life stages</Kicker>
          <StaggerText
            as="h2"
            className="display mt-5 text-[1.9rem] min-[400px]:text-[2.1rem] sm:text-[2.6rem] lg:text-[3.2rem]"
            text={'Specialised care for *every life stage.*'}
          />
          <span id="stages-title" className="sr-only">
            Life stages
          </span>
        </div>

        <div className="grid gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-12">
          {/* the story of the chosen stage */}
          <div className="order-2 lg:order-1 lg:col-span-5" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.article
                key={s.id}
                initial={reduce ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.45, ease: EASE }}
                className="flex h-full flex-col"
              >
                <p className="kicker">{s.span}</p>
                <h3 className="display mt-4 text-[2rem] md:text-[2.5rem]">
                  {first} <em className="accent">{rest.join(' ')}</em>
                </h3>
                <p lang="ta" className="mt-3 text-[1.02rem] leading-relaxed text-glow/80">
                  {s.tamil}
                </p>
                <blockquote className="mt-6 border-l-2 border-brand/30 pl-4 text-[1.05rem] italic leading-relaxed text-text/80">
                  “{opening(s.story)}”
                </blockquote>
                <p className="mt-6 font-medium text-text">{s.promise}</p>
                <ul className="mt-4 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
                  {s.bullets.slice(0, 4).map((b) => (
                    <li key={b} className="flex gap-2.5 text-[0.95rem] leading-snug text-text/80">
                      <span aria-hidden className="mt-[0.5em] h-1.5 w-1.5 shrink-0 rounded-full bg-brand/60" />
                      {b}
                    </li>
                  ))}
                </ul>
                <p className="mt-6 font-medium text-brand lg:mt-auto lg:pt-6">{s.sign}</p>
              </motion.article>
            </AnimatePresence>
          </div>

          {/* the photo accordion */}
          <div
            role="tablist"
            aria-label="Life stages"
            className="order-1 flex h-[26rem] flex-col gap-2.5 sm:h-[30rem] lg:order-2 lg:col-span-7 lg:h-[min(34rem,58vh)] lg:flex-row lg:gap-3"
          >
            {LIFE_STAGES.map((st, i) => {
              const on = i === active
              return (
                <motion.button
                  key={st.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => choose(i)}
                  onFocus={() => !pinned() && setActive(i)}
                  animate={{ flexGrow: on ? 5 : 1 }}
                  transition={{ duration: reduce ? 0 : 0.7, ease: EASE }}
                  className="group relative min-h-0 min-w-0 basis-0 overflow-hidden rounded-[1.5rem] text-left outline-none ring-brand/60 focus-visible:ring-2"
                >
                  <Photo
                    name={IMAGES[i].name}
                    alt={IMAGES[i].alt}
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 ${on ? 'scale-100' : 'scale-110'}`}
                  />
                  <span
                    aria-hidden
                    className={`absolute inset-0 transition-colors duration-500 ${on ? 'bg-gradient-to-t from-[#1a1030]/70 via-[#1a1030]/10 to-transparent' : 'bg-[#1a1030]/45 group-hover:bg-[#1a1030]/35'}`}
                  />
                  {/* the title: along the bottom when open, standing up the strip when closed */}
                  <span
                    className={`absolute bottom-5 left-5 right-5 font-medium transition-opacity duration-300 ${on ? 'opacity-100 delay-200' : 'opacity-0'}`}
                    style={{ color: '#fff' }}
                  >
                    <span className="block text-[0.75rem] uppercase tracking-[0.14em]" style={{ color: 'rgba(255,255,255,0.8)' }}>{st.span}</span>
                    <span className="display mt-1 block text-[1.6rem] md:text-[1.9rem]" style={{ color: '#fff' }}>{st.title}</span>
                  </span>
                  <span
                    aria-hidden
                    className={`absolute left-5 top-1/2 -translate-y-1/2 whitespace-nowrap text-[1rem] font-medium transition-opacity duration-300 lg:bottom-6 lg:left-1/2 lg:top-auto lg:-translate-x-1/2 lg:translate-y-0 lg:[writing-mode:vertical-rl] lg:rotate-180 ${on ? 'opacity-0' : 'opacity-100'}`}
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
      </div>
    </section>
  )
}
