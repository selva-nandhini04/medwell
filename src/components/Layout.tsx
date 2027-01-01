import { useEffect, type ReactNode } from 'react'
import Lenis from 'lenis'
import { MotionConfig } from 'motion/react'
import { Nav, type PageId } from './Nav'
import { Footer } from './Footer'
import { MobileCTA } from './MobileCTA'
import { SectionRail } from './SectionRail'
import { usePrefersReducedMotion } from '../lib/hooks'
import { setLenis } from '../lib/scroll'

/** The frame every page shares: smooth scrolling, the navigation, the footer, the mobile booking bar. */
export function Layout({ page, children }: { page: PageId; children: ReactNode }) {
  const reduced = usePrefersReducedMotion()

  // inertial smooth scrolling; native scrolling when the user prefers reduced motion
  useEffect(() => {
    if (reduced) return
    const lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.7, touchMultiplier: 1, anchors: { offset: 0 } })
    setLenis(lenis)
    let raf = requestAnimationFrame(function tick(t) {
      lenis.raf(t)
      raf = requestAnimationFrame(tick)
    })
    return () => {
      cancelAnimationFrame(raf)
      setLenis(null)
      lenis.destroy()
    }
  }, [reduced])

  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-text focus:px-4 focus:py-2 focus:text-ink-950"
      >
        Skip to content
      </a>
      <Nav page={page} />
      <main id="main">{children}</main>
      <SectionRail />
      <Footer rise={page !== 'home'} showLogo={page === 'home' || page === 'about'} />
      <MobileCTA />
    </MotionConfig>
  )
}
