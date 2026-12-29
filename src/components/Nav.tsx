import { AnimatePresence, motion } from 'motion/react'
import { ArrowUpRight, Menu, Phone, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { CLINIC } from '../data/clinic'
import { Cta } from './fx/Cta'

export type PageId = 'home' | 'about' | 'services' | 'stories' | 'tools' | 'contact'

export const NAV_LINKS: { id: PageId; label: string; href: string }[] = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'about', label: 'About', href: '/about/' },
  { id: 'services', label: 'Our Services', href: '/services/' },
  { id: 'stories', label: 'Patient Stories', href: '/stories/' },
  { id: 'tools', label: 'Tools', href: '/tools/' },
  { id: 'contact', label: 'Contact', href: '/contact/' },
]

export function Nav({ page }: { page: PageId }) {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  // over a dark area (any element marked data-nav-dark) the bar turns white on dark glass
  const [dark, setDark] = useState(false)

  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 40)
      const y = 36 // the middle of the bar
      setDark(
        [...document.querySelectorAll('[data-nav-dark]')].some((el) => {
          const r = el.getBoundingClientRect()
          return r.top <= y && r.bottom > y
        }),
      )
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => {
      window.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
    }
  }, [])
  const onDark = dark && !open

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div
        className={`transition-[background-color,border-color,backdrop-filter] duration-500 ${
          onDark
            ? scrolled
              ? 'border-b border-white/10 bg-[#0b0616]/60 backdrop-blur-xl backdrop-saturate-150'
              : 'border-b border-transparent'
            : scrolled && !open
              ? 'border-b border-white/[0.07] bg-ink-950/70 backdrop-blur-xl backdrop-saturate-150'
              : 'border-b border-transparent'
        }`}
      >
        <nav
          aria-label="Primary"
          className="mx-auto flex h-[4.5rem] max-w-[1400px] items-center justify-between px-6 md:px-12"
        >
          <a href="/" className="relative z-10 shrink-0" aria-label="Medwell Women's Speciality Clinic — home">
            <img
              src={onDark ? '/img/medwell-logo-light.png' : '/img/medwell-logo.svg'}
              alt="Medwell Women's Speciality Clinic"
              width={1212}
              height={386}
              data-nav-logo
              className="h-9 w-auto md:h-10"
            />
          </a>

          <ul className="hidden items-center gap-8 lg:flex xl:gap-10">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  aria-current={l.id === page ? 'page' : undefined}
                  className={`group relative text-[0.92rem] font-medium transition-colors hover:text-text ${onDark ? (l.id === page ? '!text-[#fff]' : '!text-[#fff]/75 hover:!text-[#fff]') : l.id === page ? 'text-text' : 'text-text/70'}`}
                >
                  {l.label}
                  <span className={`absolute -bottom-2 left-0 h-[2px] w-full origin-left rounded-full bg-gradient-to-r from-glow via-violet to-orchid transition-transform duration-500 group-hover:scale-x-100 ${l.id === page ? 'scale-x-100' : 'scale-x-0'}`} />
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <Cta href="#appointment" className="cta--sm hidden sm:inline-flex">
              Book a visit
            </Cta>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              className={`relative z-10 grid h-11 w-11 place-items-center rounded-full border lg:hidden ${onDark ? 'border-[#fff]/25 !text-[#fff]' : 'border-white/15 text-text'}`}
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ clipPath: 'circle(0% at 100% 0%)' }}
            animate={{ clipPath: 'circle(150% at 100% 0%)' }}
            exit={{ clipPath: 'circle(0% at 100% 0%)' }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 -z-10 flex flex-col bg-ink-900 px-6 pb-10 pt-28 lg:hidden"
          >
            <ul className="flex flex-col">
              {NAV_LINKS.map((l, i) => (
                <motion.li
                  key={l.href}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.05, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="border-b border-white/[0.07]"
                >
                  <a
                    href={l.href}
                    onClick={() => setOpen(false)}
                    aria-current={l.id === page ? 'page' : undefined}
                    className="display flex aria-[current=page]:text-glow items-baseline justify-between gap-4 py-4 text-[1.75rem] min-[400px]:text-[2rem]"
                  >
                    {l.label}
                    <span className="index-num text-sm">0{i + 1}</span>
                  </a>
                </motion.li>
              ))}
            </ul>
            <div className="mt-auto flex flex-col gap-3">
              <a href="#appointment" onClick={() => setOpen(false)} className="cta justify-between">
                <span>Book an appointment</span>
                <span className="cta__disc" aria-hidden>
                  <ArrowUpRight size={18} strokeWidth={1.75} />
                </span>
              </a>
              <a href={CLINIC.phoneHref} className="ghost-btn justify-center">
                <Phone size={16} aria-hidden /> {CLINIC.phoneDisplay}
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
