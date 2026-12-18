import { motion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'
import { CLINIC } from '../data/clinic'
import { PHOTO_CREDITS } from '../data/credits'
import { NAV_LINKS } from './Nav'

export function Footer() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] })
  const wordY = useTransform(scrollYProgress, [0, 1], ['40%', '0%'])

  return (
    <footer ref={ref} className="relative overflow-hidden bg-[#0b0613] pb-28 pt-24 md:pb-10 md:pt-32">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[60%]"
        style={{ background: 'radial-gradient(60% 70% at 50% 100%, rgba(113,55,165,0.28), transparent 70%)' }}
      />
      <div className="relative mx-auto grid max-w-[1400px] gap-14 px-6 md:grid-cols-2 lg:grid-cols-12 md:px-12">
        <div className="md:col-span-2 lg:col-span-5">
          <p className="display text-[1.75rem] leading-[1.05] min-[400px]:text-[2rem] md:text-[2.6rem] lg:text-[2.3rem] xl:text-5xl">
            Every beautiful beginning deserves <em className="stroke-text">extraordinary care.</em>
          </p>
          <p className="mt-6 max-w-md text-[0.95rem] leading-relaxed text-muted">
            “{CLINIC.tagline}” {CLINIC.about}
          </p>
          <a href="#appointment" className="link-draw mt-8 text-glow">
            Book an appointment
          </a>
        </div>
        <nav aria-label="Footer" className="lg:col-span-2 lg:col-start-7">
          <h2 className="label">Explore</h2>
          <ul className="mt-5 grid gap-2.5">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="text-[0.95rem] text-text/80 transition-colors hover:text-glow">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="lg:col-span-4 lg:col-start-9">
          <h2 className="label">Visit</h2>
          <address className="mt-5 grid gap-2.5 not-italic text-text/80">
            <span>{CLINIC.address.join(' ')}</span>
            <a href={CLINIC.phoneHref} className="hover:text-glow">
              {CLINIC.phoneDisplay}
            </a>
            <a href={`mailto:${CLINIC.email}`} className="hover:text-glow">
              {CLINIC.email}
            </a>
            <span className="text-muted">Mon – Sat · 10:00 AM – 08:00 PM</span>
          </address>
          {CLINIC.social.length > 0 && (
            <ul className="mt-6 flex gap-4">
              {CLINIC.social.map((s) => (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noreferrer" className="text-sm hover:text-glow">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* the name, set enormous, rising into place. An SVG with textLength always fits the
          viewport exactly, whatever the screen width or font metrics. */}
      <div aria-hidden className="relative mx-auto mt-20 max-w-[1600px] overflow-hidden px-4 md:mt-28 md:px-8">
        <motion.svg style={{ y: wordY }} viewBox="0 0 1000 250" className="block h-auto w-full select-none">
          <defs>
            <linearGradient id="footer-word" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#e6d4fb" />
              <stop offset="0.5" stopColor="#a56ae0" />
              <stop offset="1" stopColor="#7137a5" stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <text
            x="500"
            y="205"
            textAnchor="middle"
            textLength="980"
            lengthAdjust="spacingAndGlyphs"
            fill="url(#footer-word)"
            style={{ fontFamily: 'Poppins, sans-serif', fontWeight: 800, fontSize: 262, letterSpacing: '-0.02em' }}
          >
            MEDWELL
          </text>
        </motion.svg>
      </div>

      <div className="relative mx-auto flex max-w-[1400px] flex-col gap-6 border-t border-white/[0.08] px-6 pt-8 text-xs text-muted/80 md:px-12">
        <div className="flex flex-col justify-between gap-3 md:flex-row">
          <p>© {new Date().getFullYear()} Medwell Women’s Speciality Clinic, Thanjavur. All rights reserved.</p>
          <p>This website offers general information and is not a substitute for medical advice.</p>
        </div>
        <details className="group">
          <summary className="cursor-pointer list-none text-muted/80 hover:text-text">Photo credits</summary>
          <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {PHOTO_CREDITS.map((c) => (
              <li key={c.what}>
                {c.what} — {c.who} · {c.license}
              </li>
            ))}
          </ul>
        </details>
      </div>
    </footer>
  )
}
