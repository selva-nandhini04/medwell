import { motion, useScroll, useTransform } from 'motion/react'
import { MessageCircle, Phone } from 'lucide-react'
import { useRef } from 'react'
import { CLINIC } from '../data/clinic'
import { Cta } from './fx/Cta'
import { Reveal, StaggerText } from './fx/Text'

/** Closing invitation: a quiet headline, the ways to book, and one framed photograph. */
export function Appointment() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-8%', '8%'])

  return (
    <section id="appointment" ref={ref} className="relative overflow-hidden bg-ink-900 py-20 md:py-28">
      <div className="mx-auto grid max-w-[1200px] gap-16 px-6 md:px-12 lg:grid-cols-12 lg:items-center lg:gap-10">
        <div className="lg:col-span-6">
          <p className="kicker">Take your first step today</p>
          <StaggerText
            as="h2"
            className="display mt-6 max-w-[14ch] text-[2.1rem] sm:text-[2.8rem] lg:text-[3.5rem]"
            text={'Your well-being matters.\n*Let’s begin.*'}
          />
          <p className="mt-6 max-w-md leading-relaxed text-muted">
            Book online, call us, or send a message on WhatsApp. Our team will find a time that suits you.
          </p>
          <Reveal className="mt-10 flex flex-wrap items-center gap-3">
            <Cta href={CLINIC.bookingHref} external>
              Book your appointment<span className="sr-only"> (opens Docterz in a new tab)</span>
            </Cta>
            <a href={CLINIC.phoneHref} className="ghost-btn">
              <Phone size={16} aria-hidden /> {CLINIC.phoneDisplay}
            </a>
            <a href={CLINIC.whatsappHref} target="_blank" rel="noreferrer" className="ghost-btn">
              <MessageCircle size={16} aria-hidden /> WhatsApp
            </a>
          </Reveal>
        </div>

        <Reveal delay={0.1} className="lg:col-span-5 lg:col-start-8">
          <div data-thread-anchor="appointment-photo" className="relative mx-auto max-w-[30rem] lg:-mr-10">
            <motion.img style={{ y }} src="/img/cutouts/doctor-booking.webp" alt="A doctor in scrubs with a stethoscope and clipboard" width={1000} height={1250} loading="lazy" className="block h-auto w-full" />
          </div>
        </Reveal>
      </div>
    </section>
  )
}
