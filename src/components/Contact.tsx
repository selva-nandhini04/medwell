import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CLINIC } from '../data/clinic'
import { Cta } from './fx/Cta'
import { Kicker, Reveal, StaggerText } from './fx/Text'
import { SideBackdrop } from './fx/SideBackdrop'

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
    <div ref={ref} className="relative h-full min-h-[22rem] overflow-hidden rounded-[2rem] bg-ink-900">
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
      <Cta href={CLINIC.directionsHref} external className="cta--sm absolute bottom-4 left-4 shadow-lg">
        Get directions
      </Cta>
    </div>
  )
}

export function Contact() {
  return (
    <section id="contact" className="relative bg-ink-950 py-28 md:py-44">
      <SideBackdrop name="bump-window" side="right" position="object-[55%_40%]" width="w-[44%]" opacity="opacity-60" />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-12">
        <Kicker>Visit us</Kicker>
        <StaggerText
          as="h2"
          className="display mt-6 text-[1.9rem] min-[400px]:text-[2.1rem] sm:text-[2.6rem] lg:text-[3.4rem]"
          text={'We look forward to\n*walking beside you.*'}
        />

        <div className="mt-14 grid gap-10 md:mt-20 lg:grid-cols-12">
          <div className="grid content-start gap-0 lg:col-span-5">
            <Reveal className="flex gap-5 border-t border-white/10 py-7">
              <MapPin size={20} className="mt-1 shrink-0 text-glow" aria-hidden />
              <div>
                <h3 className="label">Clinic location</h3>
                <address className="mt-3 text-[1.05rem] not-italic leading-relaxed">
                  {CLINIC.address.map((l) => (
                    <span key={l} className="block">
                      {l}
                    </span>
                  ))}
                </address>
              </div>
            </Reveal>
            <Reveal className="flex gap-5 border-t border-white/10 py-7">
              <Phone size={20} className="mt-1 shrink-0 text-glow" aria-hidden />
              <div>
                <h3 className="label">Appointments</h3>
                <a href={CLINIC.phoneHref} className="display mt-3 block text-[2rem] tracking-[-0.02em] hover:text-glow sm:text-4xl">
                  {CLINIC.phoneDisplay}
                </a>
                <p className="mt-2 text-sm text-muted">
                  Call, or{' '}
                  <a href={CLINIC.whatsappHref} target="_blank" rel="noreferrer" className="underline decoration-white/30 underline-offset-4 hover:text-glow">
                    message us on WhatsApp
                  </a>
                  {' '}· Book online via{' '}
                  <a href={CLINIC.bookingHref} target="_blank" rel="noreferrer" className="underline decoration-white/30 underline-offset-4 hover:text-glow">
                    Docterz
                  </a>
                </p>
              </div>
            </Reveal>
            <Reveal className="flex gap-5 border-t border-white/10 py-7">
              <Mail size={20} className="mt-1 shrink-0 text-glow" aria-hidden />
              <div>
                <h3 className="label">Email</h3>
                <a href={`mailto:${CLINIC.email}`} className="mt-3 block text-lg hover:text-glow">
                  {CLINIC.email}
                </a>
              </div>
            </Reveal>
            <Reveal className="flex gap-5 border-y border-white/10 py-7">
              <Clock size={20} className="mt-1 shrink-0 text-glow" aria-hidden />
              <div className="flex-1">
                <h3 className="label">Clinic hours</h3>
                <dl className="mt-3 grid gap-2">
                  {CLINIC.hours.map((h) => (
                    <div key={h.days} className="flex flex-wrap justify-between gap-x-6 gap-y-1">
                      <dt className="text-muted">{h.days}</dt>
                      <dd className="font-medium">{h.time}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-4 text-sm text-muted">{CLINIC.hoursNote}</p>
              </div>
            </Reveal>
          </div>
          <Reveal className="lg:col-span-7">
            <LazyMap />
          </Reveal>
        </div>
      </div>
    </section>
  )
}
