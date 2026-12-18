import { motion, useScroll, useTransform } from 'motion/react'
import { MessageCircle, Phone } from 'lucide-react'
import { useRef } from 'react'
import { CLINIC, WELCOME_OFFER } from '../data/clinic'
import { Cta } from './fx/Cta'
import { Photo } from './fx/Photo'
import { Reveal, StaggerText } from './fx/Text'

/** Closing invitation: a full-bleed photograph rising out of a violet gradient. */
export function Appointment() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const scale = useTransform(scrollYProgress, [0, 0.6], [1.25, 1])
  const y = useTransform(scrollYProgress, [0, 1], ['-6%', '6%'])

  return (
    <section id="appointment" ref={ref} className="relative overflow-hidden bg-ink-950">
      <div className="relative flex min-h-[110svh] items-end">
        <motion.div aria-hidden style={{ scale, y }} className="absolute inset-0">
          <Photo name="hands-navy-2" alt="" sizes="100vw" className="h-full w-full object-cover object-[50%_45%]" />
        </motion.div>
        {/* violet gradient: the page's colour, washing up over the photograph */}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, #10091b 0%, rgba(16,9,27,0.35) 22%, rgba(40,17,62,0.35) 50%, rgba(77,33,120,0.82) 78%, #2a1142 100%)',
          }}
        />
        <div aria-hidden className="absolute inset-0 bg-brand/20 mix-blend-color" />

        <div className="relative mx-auto w-full max-w-[1400px] px-6 pb-20 pt-40 md:px-12 md:pb-28">
          <p className="kicker">Take your first step today</p>
          <StaggerText
            as="h2"
            className="display mt-6 max-w-[16ch] text-[2.2rem] text-ivory min-[400px]:text-[2.5rem] sm:text-6xl lg:text-[6rem]"
            text={'Your well-being matters.\n*Let’s begin.*'}
          />

          <div className="mt-14 grid gap-12 md:grid-cols-12 md:items-end">
            <Reveal className="flex flex-wrap items-center gap-4 md:col-span-7">
              <Cta href={CLINIC.bookingHref} external>
                Book your appointment<span className="sr-only"> (opens Docterz in a new tab)</span>
              </Cta>
              <a href={CLINIC.phoneHref} className="ghost-btn text-ivory">
                <Phone size={16} aria-hidden /> {CLINIC.phoneDisplay}
              </a>
              <a href={CLINIC.whatsappHref} target="_blank" rel="noreferrer" className="ghost-btn text-ivory">
                <MessageCircle size={16} aria-hidden /> WhatsApp
              </a>
            </Reveal>
            <Reveal delay={0.15} className="md:col-span-4 md:col-start-9">
              <ul className="grid gap-3 text-[0.95rem] text-ivory/85">
                {WELCOME_OFFER.map((o) => (
                  <li key={o} className="border-t border-white/20 pt-3">
                    {o}
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-xs text-ivory/60">
                First-time patient? Mention this website for a special discounted wellness checkup.
              </p>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  )
}
