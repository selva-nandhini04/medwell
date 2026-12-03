import { AnimatePresence, motion } from 'motion/react'
import { ArrowUpRight, Phone } from 'lucide-react'
import { useEffect, useState } from 'react'
import { CLINIC } from '../data/clinic'

/** Keeps booking one thumb away on small screens once the hero has passed. */
export function MobileCTA() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const on = () => {
      const appt = document.getElementById('appointment')?.getBoundingClientRect()
      const inAppt = appt ? appt.top < window.innerHeight && appt.bottom > 0 : false
      setShow(window.scrollY > window.innerHeight * 0.8 && !inAppt)
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          exit={{ y: 100 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-3 bottom-3 z-40 flex gap-2 rounded-full border border-white/10 bg-ink-900/85 p-1.5 backdrop-blur-xl md:hidden"
          style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        >
          <a href="#appointment" className="cta cta--sm flex-1 justify-between">
            <span>Book an appointment</span>
            <span className="cta__disc" aria-hidden>
              <ArrowUpRight size={16} strokeWidth={1.75} />
            </span>
          </a>
          <a href={CLINIC.phoneHref} aria-label={`Call ${CLINIC.phoneDisplay}`} className="grid w-12 place-items-center rounded-full border border-white/15">
            <Phone size={17} aria-hidden />
          </a>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
