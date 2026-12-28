import { motion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'
import { CLINIC } from '../data/clinic'
import { Photo } from './fx/Photo'

/**
 * A full-screen photograph that settles as the page scrolls (a slow zoom out), its words rising
 * in over it; then the light page rises over it as a glowing arch and the next section begins.
 */
export function ImageBridge() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] })

  const imgScale = useTransform(p, [0, 0.45], [1.14, 1])
  const textY = useTransform(p, [0.04, 0.2], ['30%', '0%'])
  const textO = useTransform(p, [0.04, 0.16, 0.4, 0.5], [0, 1, 1, 0])
  // the page rises over the photograph as a wide glowing arch, then covers it
  const arch = useTransform(p, [0.36, 0.8], ['105svh', '0svh'])
  const glow = useTransform(p, [0.36, 0.42, 0.8], [0, 1, 1])
  const descend = useTransform(p, [0.36, 0.8], ['0%', '8%'])

  return (
    <section ref={ref} aria-label={CLINIC.tagline} className="relative h-[320svh] bg-ink-950">
      <div className="sticky top-0 h-svh overflow-hidden">
        <motion.div style={{ y: descend }} className="absolute inset-0">
          <motion.div style={{ scale: imgScale }} className="absolute inset-0">
            <Photo
              name="hands-navy-2"
              alt="An expectant mother resting her hands on her belly"
              eager
              className="h-full w-full object-cover object-[50%_45%]"
              sizes="100vw"
            />
          </motion.div>
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink-950/90 via-ink-950/10 to-transparent" />
        </motion.div>

        {/* the arch: the light page with a soft violet glow along its curved edge */}
        <motion.div
          aria-hidden
          style={{ y: arch }}
          className="pointer-events-none absolute left-[-35%] top-0 h-[260svh] w-[170%] rounded-[50%] bg-ink-950 blur-[14px] will-change-transform"
        >
          {/* two halos: a wide soft violet bloom and a brighter orchid line right at the edge */}
          <motion.div
            style={{
              opacity: glow,
              boxShadow: '0 -60px 140px 60px rgba(123,53,238,0.45), 0 -14px 46px 6px rgba(214,92,246,0.55)',
            }}
            className="absolute inset-0 rounded-[50%]"
          />
        </motion.div>

        <motion.div
          style={{ opacity: textO, y: textY }}
          className="absolute inset-x-0 bottom-[max(2rem,9vh)] mx-auto max-w-[1400px] px-6 md:px-12"
        >
          <p className="kicker mb-[clamp(0.5rem,2.2vh,1.25rem)]">Since 2021, in Thanjavur</p>
          <h2 className="display t-bridge max-w-[18ch]">
            Where every woman’s <em className="accent">story</em> matters.
          </h2>
        </motion.div>
      </div>
    </section>
  )
}
