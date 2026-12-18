import { motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Photo } from './fx/Photo'
import { Kicker, StaggerText } from './fx/Text'

const ITEMS = [
  { name: 'hands-navy', caption: 'Pregnancy & maternity care', alt: 'Hands resting on a pregnant belly in a floral dress' },
  { name: 'team', caption: 'The Medwell team, Thanjavur', alt: 'The Medwell care team standing together at the clinic' },
  { name: 'young-woman', caption: 'Gentle first gynaecology visits', alt: 'A young woman holding a tablet showing the female reproductive system' },
  { name: 'mother-grass', caption: 'Wellbeing through every trimester', alt: 'An expectant mother sitting in tall grass, face lifted to the sun' },
  { name: 'couple', caption: 'Supporting your path to parenthood', alt: 'A couple embracing, holding a positive pregnancy test' },
  { name: 'crimson', caption: 'Every beginning, cared for', alt: 'A pregnant woman in a crimson dress cradling her belly' },
  { name: 'meditate', caption: 'Preventive & holistic wellness', alt: 'A woman meditating outdoors at sunrise' },
  { name: 'wisdom', caption: 'Menopause & midlife wellness', alt: 'A smiling woman in midlife holding a yoga mat' },
]

/**
 * A horizontal exhibition wall: scrolling moves the wall sideways while every frame bends
 * away from the centre of the viewport, as if the images hung on a curved gallery wall.
 */
export function CurvedGallery({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const cards = useRef<(HTMLElement | null)[]>([])
  const [span, setSpan] = useState(0)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const x = useTransform(scrollYProgress, [0, 1], [0, -span])

  useEffect(() => {
    const measure = () => {
      if (!strip.current) return
      setSpan(Math.max(0, strip.current.scrollWidth - window.innerWidth))
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  const bend = () => {
    if (reduced) return
    const vw = window.innerWidth
    for (const el of cards.current) {
      if (!el) continue
      const r = el.getBoundingClientRect()
      const c = (r.left + r.width / 2 - vw / 2) / vw // -1 … 1
      const rot = Math.max(-1, Math.min(1, c)) * -34
      const z = -Math.abs(c) * 260
      el.style.transform = `perspective(1300px) translateZ(${z}px) rotateY(${rot}deg)`
      el.style.opacity = `${1 - Math.min(0.55, Math.abs(c) * 0.5)}`
    }
  }
  useMotionValueEvent(x, 'change', bend)
  useEffect(() => {
    bend()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [span])

  return (
    <section ref={ref} aria-labelledby="gallery-title" className="relative h-[340svh] bg-ink-950">
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden pt-[4.75rem] [justify-content:safe_center]">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: 'radial-gradient(60% 50% at 50% 60%, rgba(40,17,62,0.75), transparent 75%)' }}
        />
        <div className="relative mx-auto mb-[clamp(1.25rem,5vh,3.5rem)] w-full max-w-[1400px] px-6 md:px-12">
          <Kicker className="[@media(max-height:480px)]:hidden">A gallery of beginnings</Kicker>
          <StaggerText
            as="h2"
            className="display t-panel mt-2"
            text={'One roof. *One partner.*'}
          />
          <span id="gallery-title" className="sr-only">
            Gallery
          </span>
        </div>
        <motion.div ref={strip} data-strip style={{ x }} className="relative flex w-max gap-6 pl-6 pr-[30vw] md:gap-10 md:pl-[8vw]">
          {ITEMS.map((it, i) => (
            <figure
              key={it.name}
              ref={(el) => {
                cards.current[i] = el
              }}
              className="w-[min(68vw,36vh)] shrink-0 will-change-transform sm:w-[min(42vw,38vh)] lg:w-[min(25vw,42vh)]"
            >
              <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem]">
                {it.name === 'team' ? (
                  <img
                    src="/img/clinic-photo-sm.webp"
                    alt={it.alt}
                    loading="lazy"
                    className="h-full w-full object-cover object-[50%_30%]"
                  />
                ) : (
                  <Photo name={it.name} alt={it.alt} sizes="(max-width: 768px) 70vw, 30vw" className="h-full w-full object-cover" />
                )}
                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink-950/50 to-transparent" />
              </div>
              <figcaption className="mt-[clamp(0.5rem,1.6vh,1rem)] flex items-baseline justify-between gap-4">
                <span className="text-[clamp(0.72rem,1.7vh,0.85rem)] font-semibold uppercase tracking-[0.08em] text-text/90">{it.caption}</span>
                <span className="index-num text-sm">{String(i + 1).padStart(2, '0')}</span>
              </figcaption>
            </figure>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
