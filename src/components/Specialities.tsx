import { AnimatePresence, motion, useMotionValue, useSpring, useVelocity, useTransform } from 'motion/react'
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
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-8">
            <Kicker>Our specialities</Kicker>
            <StaggerText
              as="h2"
              className="display mt-6 text-[2.7rem] sm:text-6xl lg:text-[5.4rem]"
              text={'Comprehensive care,\n*close to home.*'}
            />
            <span id="services-title" className="sr-only">
              Our specialities
            </span>
          </div>
          <p className="self-end leading-relaxed text-muted md:col-span-3 md:col-start-10">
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
              className="pointer-events-none absolute left-0 top-0 z-20 hidden md:block"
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
                <li key={s.id} className="border-b border-white/10" onPointerEnter={() => setHover(s.id)}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`svc-${s.id}`}
                    onClick={() => setOpen(isOpen ? null : s.id)}
                    className="group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-7 text-left sm:gap-5 md:grid-cols-12 md:gap-8 md:py-10"
                  >
                    <span className="h-11 w-11 overflow-hidden rounded-full sm:h-14 sm:w-14 md:hidden">
                      <Photo name={IMG[s.id].name} alt="" sizes="60px" className="h-full w-full object-cover" />
                    </span>
                    <span className="hidden text-sm tabular-nums text-muted md:col-span-1 md:block">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="md:col-span-7">
                      <span className="display block break-words text-[1.55rem] leading-[1.04] min-[380px]:text-[1.9rem] transition-[color,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-3 group-hover:text-glow md:text-6xl">
                        {s.title}
                      </span>
                    </span>
                    <span className="hidden text-muted md:col-span-3 md:block">{s.summary}</span>
                    <span
                      aria-hidden
                      className={`relative h-9 w-9 shrink-0 rounded-full border sm:h-10 sm:w-10 border-white/20 transition-[transform,background-color] duration-500 md:col-span-1 md:justify-self-end ${isOpen ? 'rotate-45 bg-ivory' : ''}`}
                    >
                      <span className={`absolute left-1/2 top-1/2 h-px w-3.5 -translate-x-1/2 ${isOpen ? 'bg-ink-950' : 'bg-text'}`} />
                      <span className={`absolute left-1/2 top-1/2 h-3.5 w-px -translate-y-1/2 ${isOpen ? 'bg-ink-950' : 'bg-text'}`} />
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
                        <div className="grid gap-6 pb-10 md:grid-cols-12 md:gap-8">
                          <p className="text-muted md:hidden">{s.summary}</p>
                          <ul className="grid gap-x-10 gap-y-3 sm:grid-cols-2 md:col-span-7 md:col-start-2">
                            {s.items.map((it) => (
                              <li key={it} className="border-t border-white/[0.07] pt-3 text-[0.97rem] text-text/85">
                                {it}
                              </li>
                            ))}
                          </ul>
                          <a href="#appointment" className="link-draw self-start text-glow md:col-span-3 md:col-start-10 md:justify-self-start">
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
