import { motion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'
import { CLINIC } from '../data/clinic'
import { Photo } from './fx/Photo'

/**
 * The hand-off from the particle story to the page: the violet field holds a small circle of
 * light (an echo of the womb glow), which opens into a photograph, then the photograph dims
 * and descends into the next section.
 */
export function ImageBridge() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] })

  const radius = useTransform(p, [0.02, 0.55], [7, 120])
  const clip = useTransform(radius, (r) => `circle(${r}% at 50% 52%)`)
  const imgScale = useTransform(p, [0, 0.6], [1.35, 1])
  const ring = useTransform(p, [0, 0.12, 0.4], [1, 1, 0])
  const ringScale = useTransform(p, [0.02, 0.55], [1, 9])
  const textY = useTransform(p, [0.3, 0.6], ['30%', '0%'])
  const textO = useTransform(p, [0.3, 0.55, 0.82, 0.95], [0, 1, 1, 0])
  const veil = useTransform(p, [0.7, 1], [0, 0.92])
  const descend = useTransform(p, [0.7, 1], ['0%', '8%'])

  return (
    <section ref={ref} aria-label={CLINIC.tagline} className="relative h-[260svh] bg-ink-950">
      <div className="sticky top-0 h-svh overflow-hidden">
        {/* the violet field the particles leave behind */}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: 'radial-gradient(70% 60% at 50% 52%, #3a1a5c 0%, #28113e 30%, #160c24 70%, #10091b 100%)' }}
        />
        <motion.div aria-hidden style={{ opacity: ring, scale: ringScale }} className="absolute left-1/2 top-[52%] -ml-[7vmax] -mt-[7vmax] h-[14vmax] w-[14vmax] rounded-full">
          <div className="h-full w-full rounded-full" style={{ boxShadow: '0 0 80px 20px rgba(198,160,242,0.35), inset 0 0 60px rgba(230,212,251,0.4)' }} />
        </motion.div>

        <motion.div style={{ clipPath: clip, y: descend }} className="absolute inset-0 will-change-[clip-path]">
          <motion.div style={{ scale: imgScale }} className="absolute inset-0">
            <Photo
              name="bump-window"
              alt="An expectant mother in silhouette by a round window, one hand resting on her belly"
              className="h-full w-full object-cover object-[50%_40%]"
              sizes="100vw"
            />
          </motion.div>
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink-950/85 via-ink-950/10 to-plum/30" />
          <motion.div aria-hidden style={{ opacity: veil }} className="absolute inset-0 bg-ink-950" />
        </motion.div>

        <motion.div
          style={{ opacity: textO, y: textY }}
          className="absolute inset-x-0 bottom-[max(2rem,9vh)] mx-auto max-w-[1400px] px-6 md:px-12"
        >
          <p className="kicker mb-[clamp(0.5rem,2.2vh,1.25rem)]">Since 2021, in Thanjavur</p>
          <h2 className="display t-bridge max-w-[16ch]">
            Where every woman’s <em className="accent text-glow">story</em> matters.
          </h2>
        </motion.div>
      </div>
    </section>
  )
}
