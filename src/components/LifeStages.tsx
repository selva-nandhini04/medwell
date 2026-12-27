import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { LIFE_STAGES } from '../data/clinic'
import { Photo } from './fx/Photo'
import { Kicker, StaggerText } from './fx/Text'

const IMAGES = [
  { name: 'young-woman', alt: 'A young woman learning about her reproductive health' },
  { name: 'hands-navy', alt: 'Hands resting on a pregnant belly' },
  { name: 'wisdom', alt: 'A smiling woman in midlife, holding a yoga mat' },
]

/**
 * A sticky photograph on one side; the stage stories scroll past on the other and the
 * photograph changes as each story takes the centre of the screen.
 */
export function LifeStages() {
  const [active, setActive] = useState(0)
  const items = useRef<(HTMLElement | null)[]>([])

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i))
        }
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    items.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <section aria-labelledby="stages-title" className="relative bg-ink-950 pb-28 md:pb-44">
      <div className="mx-auto max-w-[1400px] px-6 md:px-12">
        <div className="mb-16 grid gap-8 md:mb-24 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Kicker>Life stages</Kicker>
            <StaggerText
              as="h2"
              className="display mt-6 text-[1.9rem] min-[400px]:text-[2.1rem] sm:text-[2.6rem] lg:text-[3.4rem]"
              text={'Specialised care for\n*every life stage.*'}
            />
            <span id="stages-title" className="sr-only">
              Life stages
            </span>
          </div>
          <p className="self-end leading-relaxed text-muted lg:col-span-3 lg:col-start-10">
            Clinical expertise shaped around the physical and emotional needs of each phase of a woman’s life.
          </p>
        </div>

        <div className="grid gap-10 md:grid-cols-12 md:gap-12">
          {/* sticky photograph (desktop) */}
          <div className="hidden md:col-span-5 md:block">
            <div className="sticky top-[12vh] h-[76vh] overflow-hidden rounded-[2rem]">
              <AnimatePresence initial={false}>
                <motion.div
                  key={active}
                  initial={{ clipPath: 'inset(100% 0% 0% 0%)', scale: 1.15 }}
                  animate={{ clipPath: 'inset(0% 0% 0% 0%)', scale: 1 }}
                  exit={{ opacity: 0.4 }}
                  transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }}
                  className="absolute inset-0"
                >
                  <Photo
                    name={IMAGES[active].name}
                    alt={IMAGES[active].alt}
                    sizes="40vw"
                    className="h-full w-full object-cover"
                  />
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#15102b]/60 via-transparent to-transparent" />
                </motion.div>
              </AnimatePresence>
              <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between">
                <p className="display text-3xl text-ivory xl:text-4xl">{LIFE_STAGES[active].title}</p>
                <p className="index-num text-sm">
                  {active + 1} / {LIFE_STAGES.length}
                </p>
              </div>
            </div>
          </div>

          {/* scrolling stories */}
          <div className="md:col-span-6 md:col-start-7">
            {LIFE_STAGES.map((s, i) => (
              <article
                key={s.id}
                data-i={i}
                ref={(el) => {
                  items.current[i] = el
                }}
                className="border-t border-white/10 py-14 md:min-h-[90vh] md:py-24"
              >
                <div className="mb-8 overflow-hidden rounded-[1.5rem] md:hidden">
                  <Photo name={IMAGES[i].name} alt={IMAGES[i].alt} className="aspect-[4/3] w-full object-cover" />
                </div>
                <p className="kicker">{s.span}</p>
                <h3 className="display mt-5 text-[1.9rem] min-[400px]:text-[2.1rem] md:text-[2.3rem] lg:text-[2.6rem] xl:text-[2.8rem]">
                  {s.title.split(' ')[0]} <em className="accent">{s.title.split(' ').slice(1).join(' ')}</em>
                </h3>
                <p lang="ta" className="mt-6 text-lg leading-relaxed text-glow/80">
                  {s.tamil}
                </p>
                <blockquote className="accent mt-10 text-xl leading-snug text-text/90 md:text-[1.4rem]">
                  “{s.story.replace(/^"|"$/g, '')}”
                </blockquote>
                <p className="mt-10 font-medium text-lavender">{s.promise}</p>
                <p className="mt-3 leading-relaxed text-muted">{s.body}</p>
                <p className="mt-4 text-[0.95rem] text-text/70">{s.summary}</p>
                <ul className="mt-8 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                  {s.bullets.map((b) => (
                    <li key={b} className="border-t border-white/[0.07] pt-3 text-[0.95rem] leading-snug text-text/85">
                      {b}
                    </li>
                  ))}
                </ul>
                <p className="chip mt-8 !border-glow/30 !text-glow">{s.sign}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
