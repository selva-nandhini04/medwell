import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import { ArrowUpRight, Star } from 'lucide-react'
import { useRef } from 'react'
import { GOOGLE_REVIEWS } from '../data/clinic'
import { Kicker, Reveal, StaggerText } from './fx/Text'
import { SideBackdrop } from './fx/SideBackdrop'

type Review = (typeof GOOGLE_REVIEWS.items)[number]

/** Google's "G", used only to say where these reviews come from. */
function GoogleG({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  )
}

function ReviewCard({ r, className = 'w-[22rem]' }: { r: Review; className?: string }) {
  const initials = r.name
    .replace(/\./g, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
  return (
    <figure className={`glass flex h-full shrink-0 flex-col p-6 md:p-7 ${className}`}>
      <div className="flex items-center justify-between">
        <span
          aria-hidden
          className="grad-text font-sans text-5xl font-bold leading-[0.6]"
        >
          “
        </span>
        <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[0.68rem] font-medium text-text/70">
          <GoogleG size={14} />
          Google review
        </span>
      </div>
      <blockquote className="mt-5 flex-1 text-[0.95rem] font-light leading-relaxed text-text/90">{r.text}</blockquote>
      <figcaption className="mt-6 flex items-center gap-3 border-t border-white/10 pt-5">
        <span
          aria-hidden
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet to-orchid text-xs font-bold text-ivory"
        >
          {initials}
        </span>
        <span className="font-semibold tracking-[0.02em]">{r.name}</span>
      </figcaption>
    </figure>
  )
}

/**
 * A row of cards that drifts endlessly and speeds up with the page's scroll velocity
 * (after React Bits' "Scroll Velocity"). Hover or touch slows it to a stop for reading.
 */
function VelocityRow({ items, baseSpeed }: { items: Review[]; baseSpeed: number }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const x = useMotionValue(0)
  const hold = useRef(1) // 1 = auto-scrolling, eases to 0 while hovered/dragged
  const holdTarget = useRef(1)
  const hovering = useRef(false)
  const dragging = useRef(false)
  const dragStartX = useRef(0)
  const dragStartVal = useRef(0)

  const wrap = (v: number) => {
    while (v <= -50) v += 50
    while (v > 0) v -= 50
    return v
  }

  // Always smoothly auto-scroll unless hovered or dragged by mouse
  useAnimationFrame((_, delta) => {
    hold.current += (holdTarget.current - hold.current) * 0.1
    if (dragging.current || hold.current < 0.01) return
    const move = baseSpeed * (delta / 1000) * hold.current
    x.set(wrap(x.get() + move))
  })
  const tx = useTransform(x, (v) => `${v}%`)

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragging.current = true
    holdTarget.current = 0
    dragStartX.current = e.clientX
    dragStartVal.current = x.get()
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return
    const w = trackRef.current?.scrollWidth || 1
    const pctDelta = ((e.clientX - dragStartX.current) / w) * 100
    x.set(wrap(dragStartVal.current + pctDelta))
  }

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return
    dragging.current = false
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    if (!hovering.current) holdTarget.current = 1
  }

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    // When hovering over the row, mouse wheel smoothly scrubs left/right
    if (!hovering.current && Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    if (!delta) return
    e.preventDefault()
    const w = trackRef.current?.scrollWidth || 1
    x.set(wrap(x.get() - (delta / w) * 100))
  }

  return (
    <div
      className="cursor-grab overflow-hidden select-none active:cursor-grabbing"
      onPointerEnter={() => {
        hovering.current = true
        holdTarget.current = 0
      }}
      onPointerLeave={() => {
        hovering.current = false
        dragging.current = false
        holdTarget.current = 1
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onWheel={onWheel}
    >
      <motion.div ref={trackRef} style={{ x: tx }} className="flex w-max">
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1 || undefined} className="flex gap-5 pr-5">
            {items.map((r) => (
              <li key={r.name} className="flex">
                <ReviewCard r={r} />
              </li>
            ))}
          </ul>
        ))}
      </motion.div>
    </div>
  )
}

export function GoogleReviews() {
  const reduce = useReducedMotion()
  const items = GOOGLE_REVIEWS.items
  const full = Math.floor(GOOGLE_REVIEWS.rating)
  const part = GOOGLE_REVIEWS.rating - full

  return (
    <section aria-label="Google reviews" className="relative overflow-hidden bg-ink-950 py-14 md:py-20">
      <SideBackdrop name="mother-daughter" side="left" position="object-[50%_35%]" width="w-[44%]" opacity="opacity-70" />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-12">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="flex flex-col items-start lg:col-span-7">
            <Kicker>Google reviews</Kicker>
            <div data-thread-anchor="reviews-title" className="mt-4 inline-block">
              <StaggerText
                as="h2"
                className="display text-[1.9rem] min-[400px]:text-[2.1rem] sm:text-[2.6rem] lg:text-[3.4rem]"
                text={'Loved across\n*Thanjavur.*'}
              />
            </div>
          </div>
          <Reveal className="lg:col-span-5 lg:justify-self-end">
            <a
              href={GOOGLE_REVIEWS.href}
              target="_blank"
              rel="noreferrer"
              data-thread-anchor="reviews-badge"
              className="glass group inline-flex max-w-full items-center gap-4 p-4 pr-5 transition-colors hover:border-glow/50 sm:gap-5 sm:p-5 sm:pr-6"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ivory sm:h-14 sm:w-14">
                <GoogleG size={30} />
              </span>
              <span>
                <span className="flex items-center gap-3">
                  <span className="font-sans text-4xl font-bold leading-none">{GOOGLE_REVIEWS.rating}</span>
                  <span className="flex gap-0.5" aria-hidden>
                    {[0, 1, 2, 3, 4].map((k) => (
                      <span key={k} className="relative">
                        <Star size={17} className="text-white/20" fill="currentColor" strokeWidth={0} />
                        <span
                          className="absolute inset-0 overflow-hidden"
                          style={{ width: `${k < full ? 100 : k === full ? part * 100 : 0}%` }}
                        >
                          <Star size={17} className="text-[#fbbc04]" fill="currentColor" strokeWidth={0} />
                        </span>
                      </span>
                    ))}
                  </span>
                </span>
                <span className="mt-1.5 flex items-center gap-1.5 whitespace-nowrap text-[0.8rem] text-muted group-hover:text-text sm:text-sm">
                  <span className="sr-only">Rated {GOOGLE_REVIEWS.rating} out of 5 from </span>
                  {GOOGLE_REVIEWS.count} reviews on Google <ArrowUpRight size={14} aria-hidden />
                </span>
              </span>
            </a>
          </Reveal>
        </div>
      </div>

      <div
        className="relative mt-12 flex flex-col md:mt-14"
        style={{
          maskImage: 'linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)',
          WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)',
        }}
      >
        <VelocityRow items={items} baseSpeed={reduce ? 0 : -1.2} />
      </div>
    </section>
  )
}
