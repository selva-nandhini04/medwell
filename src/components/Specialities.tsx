import { AnimatePresence, motion, useMotionValue, useSpring, useVelocity, useTransform } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { useState, type PointerEvent } from 'react'
import { SERVICES } from '../data/clinic'
import { usePrefersReducedMotion } from '../lib/hooks'
import { Photo } from './fx/Photo'
import { Kicker, StaggerText } from './fx/Text'

const IMG: Record<string, { name: string; alt: string }> = {
  gynae: { name: 'young-woman', alt: 'A young woman learning about gynaecological health' },
  maternity: { name: 'hands-navy-2', alt: 'An expectant mother’s hands on her belly' },
  fertility: { name: 'couple', alt: 'A couple embracing with a positive pregnancy test' },
  menopause: { name: 'wisdom', alt: 'A smiling woman in midlife' },
  preventive: { name: 'meditate', alt: 'A woman meditating at sunrise' },
}

/**
 * Editorial service index. Hovering a row floats its photograph beside the cursor; the image
 * leans with the pointer's velocity. Rows open to list what the speciality covers.
 */
export function Specialities() {
  const reduced = usePrefersReducedMotion()
  const [hover, setHover] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const x = useSpring(mx, { stiffness: 180, damping: 22, mass: 0.6 })
  const y = useSpring(my, { stiffness: 180, damping: 22, mass: 0.6 })
  const vx = useVelocity(x)
  const tilt = useTransform(vx, [-1500, 1500], [-12, 12], { clamp: true })

  const onMove = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    mx.set(e.clientX - r.left)
    my.set(e.clientY - r.top)
  }

  return (
    <section id="services" aria-labelledby="services-title" className="relative bg-ink-950 py-28 md:py-44">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: 'linear-gradient(180deg, #10091b 0%, #180f27 40%, #10091b 100%)' }}
      />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-12">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Kicker>Our specialities</Kicker>
            <StaggerText
              as="h2"
              className="display mt-6 text-[2.1rem] min-[400px]:text-[2.4rem] sm:text-6xl lg:text-[clamp(3.6rem,5.6vw,5rem)]"
              text={'Comprehensive care,\n*close to home.*'}
            />
            <span id="services-title" className="sr-only">
              Our specialities
            </span>
          </div>
          <p className="self-end leading-relaxed text-muted lg:col-span-3 lg:col-start-10">
            Five areas of practice under one roof, led by an obstetrician and gynaecologist with more than fifteen years
            of experience.
          </p>
        </div>

        <div
          className="relative mt-16 md:mt-24"
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          {/* floating photograph (pointer devices) */}
          {!reduced && (
            <motion.div
              aria-hidden
              style={{ x, y, rotate: tilt }}
              className="pointer-events-none absolute left-0 top-0 z-20 hidden lg:block"
            >
              <AnimatePresence>
                {hover && (
                  <motion.div
                    key={hover}
                    initial={{ opacity: 0, scale: 0.7, clipPath: 'inset(50% 50% 50% 50% round 1rem)' }}
                    animate={{ opacity: 1, scale: 1, clipPath: 'inset(0% 0% 0% 0% round 1rem)' }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute -ml-[9rem] -mt-[11rem] h-[22rem] w-[18rem] overflow-hidden"
                  >
                    <Photo name={IMG[hover].name} alt="" sizes="300px" className="h-full w-full object-cover" />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          <ul className="border-t border-white/10">
            {SERVICES.map((s, i) => {
              const isOpen = open === s.id
              return (
                <li key={s.id} id={s.id} className={`scroll-mt-24 border-b border-white/10 transition-colors duration-500 ${isOpen ? 'bg-white/[0.025]' : ''}`} onPointerEnter={() => setHover(s.id)}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`svc-${s.id}`}
                    onClick={() => setOpen(isOpen ? null : s.id)}
                    className="group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-7 text-left sm:gap-5 lg:grid-cols-12 lg:gap-8 md:py-10"
                  >
                    <span className="h-11 w-11 overflow-hidden rounded-full sm:h-14 sm:w-14 lg:hidden">
                      <Photo name={IMG[s.id].name} alt="" sizes="60px" className="h-full w-full object-cover" />
                    </span>
                    <span className="index-num hidden text-xl lg:col-span-1 lg:block lg:pl-2">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="lg:col-span-7">
                      <span className="display block break-words text-[1.2rem] leading-[1.08] min-[380px]:text-[1.35rem] transition-[color,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-3 group-hover:text-glow md:text-[2.1rem] lg:text-[2.7rem]">
                        {s.title}
                      </span>
                    </span>
                    <span className="hidden text-[0.95rem] leading-relaxed text-muted lg:col-span-3 lg:block">{s.summary}</span>
                    <span aria-hidden className={`orb lg:col-span-1 lg:mr-2 lg:justify-self-end ${isOpen ? 'is-on' : ''}`}>
                      <ArrowRight size={17} strokeWidth={1.75} />
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`svc-${s.id}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="grid gap-6 pb-10 lg:grid-cols-12 lg:gap-8 lg:px-2">
                          <p className="text-muted lg:hidden">{s.summary}</p>
                          <ul className="grid gap-x-10 gap-y-3 sm:grid-cols-2 lg:col-span-7 lg:col-start-2">
                            {s.items.map((it) => (
                              <li key={it} className="border-t border-white/[0.07] pt-3 text-[0.97rem] text-text/85">
                                {it}
                              </li>
                            ))}
                          </ul>
                          <a href="#appointment" className="link-draw self-start text-glow lg:col-span-3 lg:col-start-10 lg:justify-self-start">
                            Book a consultation
                          </a>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}
