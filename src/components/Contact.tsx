import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CLINIC } from '../data/clinic'
import { Cta } from './fx/Cta'
import { Kicker, Reveal, StaggerText } from './fx/Text'

function LazyMap() {
  const ref = useRef<HTMLDivElement>(null)
  const [load, setLoad] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setLoad(true)
          io.disconnect()
        }
      },
      { rootMargin: '400px' },
    )
    io.observe(ref.current!)
    return () => io.disconnect()
  }, [])
  return (
    <div
      ref={ref}
      className="relative h-[260px] w-full overflow-hidden rounded-2xl border border-line bg-ink-900 shadow-[0_18px_40px_-30px_rgba(33,18,80,0.3)] sm:h-[300px] lg:h-[340px]"
    >
      {load ? (
        <iframe
          title="Map showing Medwell Women's Clinic, Thanjavur"
          src={CLINIC.mapEmbed}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="map-dark absolute inset-0 h-full w-full border-0"
          allowFullScreen
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center text-sm text-muted">Loading map…</div>
      )}
      <Cta href={CLINIC.directionsHref} external className="cta--sm absolute bottom-3 left-3 shadow-md">
        Get directions
      </Cta>
    </div>
  )
}

export function Contact() {
  return (
    <section id="contact" className="relative bg-ink-950 py-12 md:py-16">
      <div className="relative mx-auto max-w-[1200px] px-6 md:px-12">
        <div className="max-w-[38rem]">
          <Kicker>Visit us</Kicker>
          <StaggerText
            as="h2"
            className="display mt-3 text-[1.9rem] min-[400px]:text-[2.1rem] sm:text-[2.5rem] lg:text-[3rem]"
            text={'We look forward to\n*walking beside you.*'}
          />
        </div>

        <div className="mt-8 grid items-start gap-6 md:mt-10 lg:grid-cols-12 lg:gap-8">
          {/* Neat 2x2 contact info grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
            <Reveal className="glass flex flex-col gap-3 p-5">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-plum/70 text-brand">
                  <MapPin size={18} aria-hidden />
                </span>
                <h3 className="label">Clinic location</h3>
              </div>
              <address className="text-[0.95rem] not-italic leading-relaxed text-text/80">
                {CLINIC.address.map((l) => (
                  <span key={l} className="block">
                    {l}
                  </span>
                ))}
              </address>
            </Reveal>

            <Reveal className="glass flex flex-col gap-3 p-5">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-plum/70 text-brand">
                  <Phone size={18} aria-hidden />
                </span>
                <h3 className="label">Appointments</h3>
              </div>
              <a href={CLINIC.phoneHref} className="display text-[1.55rem] font-semibold tracking-[-0.02em] text-text hover:text-brand">
                {CLINIC.phoneDisplay}
              </a>
              <p className="text-xs leading-relaxed text-muted">
                <a href={CLINIC.whatsappHref} target="_blank" rel="noreferrer" className="underline decoration-brand/30 underline-offset-4 hover:text-brand">
                  WhatsApp
                </a>
                {' · '}
                <a href={CLINIC.bookingHref} target="_blank" rel="noreferrer" className="underline decoration-brand/30 underline-offset-4 hover:text-brand">
                  Book via Docterz
                </a>
              </p>
            </Reveal>

            <Reveal className="glass flex flex-col gap-3 p-5">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-plum/70 text-brand">
                  <Mail size={18} aria-hidden />
                </span>
                <h3 className="label">Email</h3>
              </div>
              <a href={`mailto:${CLINIC.email}`} className="break-all text-[0.98rem] font-medium text-text/85 hover:text-brand">
                {CLINIC.email}
              </a>
            </Reveal>

            <Reveal className="glass flex flex-col gap-3 p-5">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-plum/70 text-brand">
                  <Clock size={18} aria-hidden />
                </span>
                <h3 className="label">Clinic hours</h3>
              </div>
              <dl className="grid gap-1.5 text-[0.88rem]">
                {CLINIC.hours.map((h) => (
                  <div key={h.days} className="flex flex-col">
                    <dt className="text-muted">{h.days}</dt>
                    <dd className="font-medium text-text/85">{h.time}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>

          {/* Compact, well-proportioned map */}
          <Reveal className="lg:col-span-6">
            <LazyMap />
            <p className="mt-2.5 text-xs text-muted">{CLINIC.hoursNote}</p>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
