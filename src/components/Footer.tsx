import { motion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'
import { CLINIC } from '../data/clinic'
import { PHOTO_CREDITS } from '../data/credits'
import { NAV_LINKS } from './Nav'

/** `rise`: the logo rises into place as the footer scrolls in. The home page keeps it still,
 *  because there the Living Thread ends on it and embroiders it. */
export function Footer({ rise = true, showLogo = true }: { rise?: boolean; showLogo?: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] })
  const wordY = useTransform(scrollYProgress, [0, 1], ['10%', '0%'])
  // Phase 1 (0 → 0.42): pure purple watercolor cloud gathers in the center
  // Phase 2 (0.42 → 0.92): cloud dissolves while the full-width logo slowly blooms outward from the middle
  const cloudOpacity = useTransform(scrollYProgress, [0, 0.3, 0.48, 0.88], [0, 0.95, 0.92, 0.06])
  const cloudScale = useTransform(scrollYProgress, [0, 0.42, 0.92], [0.75, 1.05, 1.25])
  const cloudLeftX = useTransform(scrollYProgress, [0, 0.42], ['-16%', '0%'])
  const cloudRightX = useTransform(scrollYProgress, [0, 0.42], ['16%', '0%'])

  const logoOpacity = useTransform(scrollYProgress, [0.4, 0.82], [0, 1])
  const logoScale = useTransform(scrollYProgress, [0.4, 0.92], [0.45, 1])
  const logoBlur = useTransform(scrollYProgress, [0.4, 0.82], ['blur(18px)', 'blur(0px)'])

  return (
    <footer ref={ref} className="relative overflow-hidden border-t border-white/[0.06] bg-ink-950 pb-20 pt-14 md:pb-10 md:pt-20">
      <div className="relative mx-auto grid max-w-[1400px] gap-14 px-6 md:grid-cols-2 lg:grid-cols-12 md:px-12">
        <div className="md:col-span-2 lg:col-span-5">
          <img
            src="/img/mothers-love-sticker.jpg"
            alt="Healthcare Resembling Mother’s Love"
            loading="lazy"
            draggable={false}
            className="block w-full max-w-[19rem] select-none mix-blend-multiply sm:max-w-[22rem]"
          />
          <a href="#appointment" className="link-draw mt-5 text-glow">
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

      {/* the Medwell logo, full screen-width with watercolor cloud-to-logo formation (kept uncropped) */}
      {showLogo && (
        <div className="relative mx-auto mt-10 flex w-full max-w-[1600px] items-center justify-center overflow-hidden px-4 py-6 md:mt-14 md:px-8 md:py-10">
          {/* Pure purple watercolor wash cloud (matching the service artwork washes) converging into the logo */}
          <motion.div
            aria-hidden
            style={{ opacity: cloudOpacity, scale: cloudScale }}
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <svg viewBox="0 0 1200 380" className="h-full w-full overflow-visible" preserveAspectRatio="xMidYMid slice">
              <defs>
                <filter id="footer-wc-blur" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="24" />
                </filter>
              </defs>
              <g filter="url(#footer-wc-blur)">
                <motion.path
                  style={{ x: cloudLeftX }}
                  d="M120 190 C110 95, 260 55, 390 85 C500 110, 560 75, 650 110 C710 135, 690 250, 570 295 C430 345, 210 330, 145 260 Z"
                  fill="#9d73f2"
                  fillOpacity="0.62"
                />
                <motion.path
                  style={{ x: cloudRightX }}
                  d="M520 170 C540 80, 720 45, 890 80 C1040 110, 1110 155, 1085 245 C1060 325, 890 345, 730 315 C590 290, 505 245, 520 170 Z"
                  fill="#7b35ee"
                  fillOpacity="0.52"
                />
                <path
                  d="M310 140 C380 85, 580 70, 730 120 C840 155, 860 250, 740 285 C600 325, 400 300, 325 235 C270 190, 275 168, 310 140 Z"
                  fill="#c4adfa"
                  fillOpacity="0.58"
                />
              </g>
            </svg>
          </motion.div>

          <motion.img
            style={{
              y: rise ? wordY : 0,
              opacity: logoOpacity,
              scale: logoScale,
              filter: logoBlur,
              transformOrigin: 'center center',
            }}
            src="/img/medwell-logo.svg"
            data-thread-obj="logo"
            alt="Medwell Women’s Speciality Clinic"
            width={1212}
            height={386}
            loading="lazy"
            draggable={false}
            className="relative z-10 block h-auto w-full select-none object-contain"
          />
        </div>
      )}

      <div className="relative mx-auto flex max-w-[1400px] flex-col gap-6 mt-12 border-t border-white/[0.08] px-6 pt-8 md:mt-16 text-xs text-muted/80 md:px-12">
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
