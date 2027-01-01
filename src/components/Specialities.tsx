import { AnimatePresence, motion } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { SERVICES } from '../data/clinic'
import { Kicker, Reveal, StaggerText } from './fx/Text'

const EASE = [0.22, 1, 0.36, 1] as const

const IMG: Record<string, { name: string; alt: string }> = {
  gynae: { name: 'young-woman', alt: 'A smiling young woman' },
  maternity: { name: 'hands-navy', alt: 'An expectant mother’s hands on her belly' },
  fertility: { name: 'couple', alt: 'A smiling couple in traditional dress' },
  menopause: { name: 'wisdom', alt: 'An older woman reading in a chair' },
  preventive: { name: 'meditate', alt: 'A smiling young woman outdoors' },
}

/**
 * Modern speciality cards: heading always visible along the bottom; hovering the cursor
 * smoothly reveals the description, care tags, and booking link.
 */
export function Specialities() {
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  return (
    <section id="services" aria-labelledby="services-title" className="relative bg-ink-950 py-14 md:py-20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: 'linear-gradient(180deg, #fbfaf8 0%, #f5f2f8 45%, #fbfaf8 100%)' }}
      />
      <div className="relative mx-auto max-w-[1320px] px-6 md:px-12">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Kicker>Our specialities</Kicker>
            <StaggerText
              as="h2"
              className="display mt-4 text-[2.1rem] min-[400px]:text-[2.4rem] sm:text-[2.6rem] lg:text-[3.4rem]"
              text={'Comprehensive care,\n*close to home.*'}
            />
            <span id="services-title" className="sr-only">
              Our specialities
            </span>
          </div>
          <p className="self-end leading-relaxed text-muted lg:col-span-4">
            Five areas of practice under one roof, led by an obstetrician and gynaecologist with more than fifteen years
            of experience. Hover a card to explore.
          </p>
        </div>

        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:mt-12 lg:grid-cols-3">
          {SERVICES.map((s) => {
            const img = IMG[s.id] ?? { name: 'young-woman', alt: s.title }
            const isHovered = hoveredId === s.id
            return (
              <li key={s.id} id={s.id} className="scroll-mt-24">
                <Reveal>
                  <article
                    onMouseEnter={() => setHoveredId(s.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onFocus={() => setHoveredId(s.id)}
                    onBlur={() => setHoveredId(null)}
                    className={`relative aspect-[4/5] w-full overflow-hidden rounded-[1.75rem] border border-line bg-[#ffffff] shadow-[0_22px_50px_-28px_rgba(33,18,80,0.35)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isHovered ? '-translate-y-1 shadow-[0_32px_70px_-30px_rgba(65,32,169,0.45)]' : ''
                    }`}
                  >
                    {/* Full-bleed service watercolor artwork */}
                    <img
                      src={`/img/watercolor/svc-${s.id}.webp`}
                      alt={img.alt}
                      loading="lazy"
                      className={`h-full w-full object-cover object-top mix-blend-multiply transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isHovered ? 'scale-105' : ''
                      }`}
                    />

                    {/* Corner arrow badge */}
                    <span
                      aria-hidden
                      className={`absolute right-4 top-4 z-20 grid size-10 place-items-center rounded-full bg-[#ffffff]/90 text-brand shadow-sm backdrop-blur-sm transition-transform duration-300 ${
                        isHovered ? 'rotate-45 bg-[#ffffff]' : ''
                      }`}
                    >
                      <ArrowUpRight size={18} strokeWidth={2} />
                    </span>

                    {/* Soft violet scrim: compact at rest, deepens smoothly on cursor hover */}
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                      style={{
                        background: isHovered
                          ? 'linear-gradient(to top, rgba(25,12,59,0.93) 0%, rgba(25,12,59,0.72) 52%, rgba(25,12,59,0.22) 100%)'
                          : 'linear-gradient(to top, rgba(25,12,59,0.85) 0%, rgba(25,12,59,0.32) 32%, transparent 60%)',
                      }}
                    />

                    {/* Heading always visible at bottom; description animates in on hover */}
                    <div className="absolute inset-x-0 bottom-0 z-10 p-6 text-[#ffffff]">
                      <h3 className="display text-[1.45rem] font-semibold leading-[1.12] text-[#ffffff]">
                        {s.title}
                      </h3>

                      <AnimatePresence initial={false}>
                        {isHovered && (
                          <motion.div
                            initial={{ opacity: 0, height: 0, y: 8 }}
                            animate={{ opacity: 1, height: 'auto', y: 0 }}
                            exit={{ opacity: 0, height: 0, y: 6 }}
                            transition={{ duration: 0.38, ease: EASE }}
                            className="overflow-hidden"
                          >
                            <p className="mt-2.5 text-[0.9rem] leading-relaxed text-[#f2ecff]/90">
                              {s.summary}
                            </p>

                            <ul className="mt-4 flex flex-wrap gap-1.5">
                              {s.items.slice(0, 4).map((it) => (
                                <li
                                  key={it}
                                  className="rounded-full bg-[#ffffff]/15 px-2.5 py-1 text-[0.72rem] font-medium text-[#ffffff]/95 backdrop-blur-sm"
                                >
                                  {it}
                                </li>
                              ))}
                            </ul>

                            <a
                              href="#appointment"
                              className="mt-5 inline-flex items-center gap-1.5 text-[0.85rem] font-semibold text-[#ffffff] underline decoration-[#d6c2ff]/75 underline-offset-4 transition-opacity hover:opacity-85"
                            >
                              Book a consultation <ArrowUpRight size={15} aria-hidden />
                            </a>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </article>
                </Reveal>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
