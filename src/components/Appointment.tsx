import { motion, useScroll, useTransform } from 'motion/react'
import { MessageCircle, Phone } from 'lucide-react'
import { useRef } from 'react'
import { CLINIC } from '../data/clinic'
import { Cta } from './fx/Cta'
import { Reveal, StaggerText } from './fx/Text'

/** Closing invitation: a quiet headline, the ways to book, and one photograph beside them. */
export function Appointment() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-8%', '8%'])

  return (
    <section id="appointment" ref={ref} className="relative overflow-hidden bg-ink-900">
      {/* the photograph, whole, filling the left half; it fades into the page on its right */}
      <div
        data-thread-anchor="appointment-photo"
        className="relative h-[62svh] overflow-hidden lg:absolute lg:inset-y-0 lg:left-0 lg:h-auto lg:w-[50%]"
      >
        <motion.img
          style={{ y }}
          src="/img/photos/doctor-scrubs.webp"
          alt="A doctor in scrubs with a stethoscope and clipboard"
          width={1200}
          height={1800}
          loading="lazy"
          className="absolute -inset-y-[8%] inset-x-0 h-[116%] w-full object-cover object-[60%_35%]"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink-900 via-transparent to-transparent lg:bg-gradient-to-l lg:via-ink-900/0" />
        <div aria-hidden className="absolute inset-y-0 right-0 hidden w-1/3 bg-gradient-to-l from-ink-900 to-transparent lg:block" />
      </div>

      <div className="relative mx-auto grid max-w-[1200px] px-6 pb-20 md:px-12 lg:min-h-[100svh] lg:grid-cols-12 lg:items-center lg:py-28">
        <div className="-mt-16 lg:col-span-6 lg:col-start-7 lg:mt-0 lg:pl-10">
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
      </div>
    </section>
  )
}
