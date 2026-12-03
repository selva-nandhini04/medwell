import { useEffect, useState } from 'react'
import Lenis from 'lenis'
import { MotionConfig } from 'motion/react'
import { Nav } from './components/Nav'
import { Preloader } from './components/Preloader'
import { Journey } from './components/Journey'
import { ImageBridge } from './components/ImageBridge'
import { Philosophy } from './components/Philosophy'
import { LifeStages } from './components/LifeStages'
import { Specialities } from './components/Specialities'
import { CurvedGallery } from './components/CurvedGallery'
import { WhyMedwell } from './components/WhyMedwell'
import { Doctors } from './components/Doctors'
import { Stories } from './components/Stories'
import { Appointment } from './components/Appointment'
import { Contact } from './components/Contact'
import { Footer } from './components/Footer'
import { MobileCTA } from './components/MobileCTA'
import { usePrefersReducedMotion } from './lib/hooks'

export default function App() {
  const reduced = usePrefersReducedMotion()
  const [ready, setReady] = useState(false)

  // inertial smooth scrolling; native scrolling when the user prefers reduced motion
  useEffect(() => {
    if (reduced) return
    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, anchors: { offset: 0 } })
    let raf = requestAnimationFrame(function tick(t) {
      lenis.raf(t)
      raf = requestAnimationFrame(tick)
    })
    return () => {
      cancelAnimationFrame(raf)
      lenis.destroy()
    }
  }, [reduced])
  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#about"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-text focus:px-4 focus:py-2 focus:text-ink-950"
      >
        Skip to content
      </a>
      <Preloader reduced={reduced} onDone={() => setReady(true)} />
      <Nav />
      <main>
        <Journey ready={ready} />
        <ImageBridge />
        <Philosophy />
        <LifeStages />
        <Specialities />
        <CurvedGallery reduced={reduced} />
        <WhyMedwell />
        <Doctors />
        <Stories />
        <Appointment />
        <Contact />
      </main>
      <Footer />
      <MobileCTA />
    </MotionConfig>
  )
}
