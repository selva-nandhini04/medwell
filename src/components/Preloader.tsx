import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'

/** A brief, quiet veil while fonts settle: the brand mark and a single tuning "signal" line. */
export function Preloader({ onDone, reduced }: { onDone: () => void; reduced: boolean }) {
  const [show, setShow] = useState(true)
  useEffect(() => {
    let cancelled = false
    const min = new Promise((r) => setTimeout(r, reduced ? 150 : 1300))
    const fonts = Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 2500))])
    Promise.all([min, fonts]).then(() => {
      if (!cancelled) setShow(false)
    })
    return () => {
      cancelled = true
    }
  }, [reduced])

  return (
    <AnimatePresence onExitComplete={onDone}>
      {show && (
        <motion.div
          key="pre"
          role="status"
          aria-label="Loading"
          className="fixed inset-0 z-[100] grid place-items-center bg-ink-950"
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0.2 : 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex flex-col items-center gap-7">
            <motion.img
              src="/img/medwell-logo-light.png"
              alt=""
              className="h-12 w-auto md:h-14"
              initial={{ opacity: 0, filter: 'blur(12px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
            />
            <div className="relative h-px w-40 overflow-hidden bg-white/10">
              <motion.span
                className="absolute inset-y-0 left-0 w-full origin-left bg-gradient-to-r from-brand via-glow to-brand"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: reduced ? 0.1 : 1.2, ease: [0.65, 0, 0.35, 1] }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
