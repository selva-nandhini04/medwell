import { AnimatePresence, motion, useAnimate } from 'motion/react'
import { useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { kick } from '../../lib/haptics'
import { kickSound } from '../../lib/sound'

type Ripple = { id: number; x: number; y: number }

/**
 * Tapping or clicking the child (the bump photograph) feels like a baby's kick: a soft ring
 * pulsing out from the touch point, a tiny jolt of the image and a soft thump, plus a kick-shaped vibration
 * on any device that can vibrate (Android phones and tablets, iPhone on iOS 18+). Computers
 * have no vibration motor, so there it is the visual kick alone.
 */
export function KickZone({ children, reduced, className = '' }: { children: ReactNode; reduced: boolean; className?: string }) {
  const [scope, animate] = useAnimate<HTMLDivElement>()
  const [ripples, setRipples] = useState<Ripple[]>([])
  const nextId = useRef(0)
  const lastKick = useRef(0)

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const now = performance.now()
    if (now - lastKick.current < 450) return // let one kick finish before the next
    lastKick.current = now

    kickSound(kick())
    if (reduced) return
    const r = e.currentTarget.getBoundingClientRect()
    const id = nextId.current++
    setRipples((rs) => [...rs, { id, x: e.clientX - r.left, y: e.clientY - r.top }])
    window.setTimeout(() => setRipples((rs) => rs.filter((rp) => rp.id !== id)), 1300)
    // a thump, then a smaller nudge, matching the vibration
    animate(
      scope.current,
      { scale: [1, 1.018, 0.996, 1.008, 1], rotate: [0, -0.4, 0.25, 0, 0] },
      { duration: 0.55, ease: 'easeOut' },
    )
  }

  return (
    <div ref={scope} onClick={onClick} className={`relative [-webkit-tap-highlight-color:transparent] ${className}`}>
      {children}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
        <AnimatePresence>
          {ripples.map((rp) => [
            // the impact: a soft glow under the finger
            <motion.span
              key={`${rp.id}-glow`}
              className="absolute h-28 w-28 rounded-full bg-[radial-gradient(circle,rgb(255_244_252/0.75),rgb(214_92_246/0.35)_45%,transparent_70%)] mix-blend-screen"
              style={{ left: rp.x - 56, top: rp.y - 56 }}
              initial={{ scale: 0.3, opacity: 1, filter: 'blur(0px)' }}
              animate={{ scale: 1.4, opacity: 0, filter: 'blur(6px)' }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            />,
            // two rings, a thump and an echo
            ...[0, 0.18].map((delay, k) => (
              <motion.span
                key={`${rp.id}-${k}`}
                className="absolute h-40 w-40 rounded-full border-[3px] border-ivory/90 shadow-[0_0_30px_rgb(214_92_246/0.8),inset_0_0_24px_rgb(214_92_246/0.5)]"
                style={{ left: rp.x - 80, top: rp.y - 80 }}
                initial={{ scale: 0.15, opacity: 1, filter: 'blur(0px)' }}
                animate={{ scale: k ? 1.6 : 1.1, opacity: 0, filter: 'blur(2px)' }}
                transition={{ duration: 1.1, delay, ease: [0.22, 1, 0.36, 1] }}
              />
            )),
          ])}
        </AnimatePresence>
      </div>
    </div>
  )
}
