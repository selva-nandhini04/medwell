import { useEffect, useState } from 'react'
import { motion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'

/** The site's one continuous path: a light-grey dashed rail down the right edge that fills with
 *  light purple as you read, with a stop for every section and a soft glowing marker naming the one
 *  you are in. Sections opt in with data-rail="Label". Wide screens only. */
export function SectionRail() {
  const { scrollYProgress } = useScroll()
  const fill = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 })
  const [stops, setStops] = useState<{ label: string; at: number }[]>([])
  const [cur, setCur] = useState(0)
  const top = useTransformPct(fill)

  useEffect(() => {
    const measure = () => {
      const max = document.documentElement.scrollHeight - innerHeight
      if (max <= 0) return
      const els = [...document.querySelectorAll<HTMLElement>('[data-rail]')]
      setStops(els.map((el) => ({ label: el.dataset.rail!, at: Math.min(1, Math.max(0, (el.getBoundingClientRect().top + scrollY) / max)) })))
    }
    measure()
    const t = window.setTimeout(measure, 1500)
    addEventListener('resize', measure)
    return () => {
      window.clearTimeout(t)
      removeEventListener('resize', measure)
    }
  }, [])

  useEffect(
    () =>
      scrollYProgress.on('change', (v) => {
        let k = 0
        stops.forEach((s, j) => {
          if (v >= s.at - 0.004) k = j
        })
        setCur(k)
      }),
    [scrollYProgress, stops],
  )

  if (!stops.length) return null
  return (
    <nav aria-hidden className="pointer-events-none fixed top-[14svh] right-5 bottom-[14svh] z-[30] hidden w-6 lg:block xl:right-7">
      <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 border-l border-dashed border-[#d4d4d8]" />
      <motion.div className="absolute top-0 left-1/2 w-[2px] -translate-x-1/2 origin-top rounded-full bg-[#a884f5]" style={{ height: '100%', scaleY: fill }} />
      {stops.map((s, j) => (
        <span
          key={s.label}
          className={`absolute left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-300 ${j <= cur ? 'bg-[#a884f5]' : 'bg-[#d4d4d8]'}`}
          style={{ top: `${s.at * 100}%` }}
        />
      ))}
      <motion.div className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ top }}>
        <span className="relative block size-4 rounded-full bg-[#9268f0] shadow-[0_0_0_5px_rgba(168,132,245,0.22),0_0_20px_5px_rgba(168,132,245,0.38)]" />
        <motion.span
          key={stops[cur].label}
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: [0, 1, 1, 0], x: [8, 0, 0, 0] }}
          transition={{ duration: 2.4, times: [0, 0.12, 0.75, 1] }}
          className="absolute top-1/2 right-[calc(100%+0.75rem)] -translate-y-1/2 flex items-center gap-2.5 whitespace-nowrap font-display text-[0.92rem] italic text-[#7a4ee0]"
        >
          {stops[cur].label}<span className="h-px w-6 bg-gradient-to-r from-transparent to-[#a884f5]/70" />
        </motion.span>
      </motion.div>
    </nav>
  )
}

function useTransformPct(v: MotionValue<number>) {
  return useTransform(v, (x) => `${x * 100}%`)
}
