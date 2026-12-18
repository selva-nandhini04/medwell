import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react'
import { ArrowUpRight, Star } from 'lucide-react'
import { useRef } from 'react'
import { GOOGLE_REVIEWS } from '../data/clinic'
import { Kicker, Reveal, StaggerText } from './fx/Text'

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

function ReviewCard({ r }: { r: Review }) {
  const initials = r.name
    .replace(/\./g, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
  return (
    <figure className="glass flex h-full w-[18.5rem] shrink-0 flex-col p-6 sm:w-[22rem] md:p-7">
      <div className="flex items-center justify-between">
        <span
          aria-hidden
          className="grad-text font-sans text-5xl font-bold leading-[0.6]"
        >
          “
        </span>
        <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[0.68rem] font-medium uppercase tracking-[0.14em] text-text/70">
          <GoogleG size={14} />
          Google review
        </span>
      </div>
      <blockquote className="mt-5 flex-1 text-[0.95rem] font-light leading-relaxed text-text/90">{r.text}</blockquote>
      <figcaption className="mt-6 flex items-center gap-3 border-t border-white/10 pt-5">
        <span
          aria-hidden
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet to-orchid text-xs font-bold uppercase text-ivory"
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
  const x = useMotionValue(0)
  const { scrollY } = useScroll()
  const velocity = useVelocity(scrollY)
  const smooth = useSpring(velocity, { damping: 50, stiffness: 400 })
  const boost = useTransform(smooth, [-1000, 0, 1000], [-4, 0, 4], { clamp: false })
  const dir = useRef(1)
  const hold = useRef(1) // 1 = moving, eases toward 0 while hovered
  const holdTarget = useRef(1)

  useAnimationFrame((_, delta) => {
    hold.current += (holdTarget.current - hold.current) * 0.08
    const b = boost.get()
    if (b < 0) dir.current = -1
    else if (b > 0) dir.current = 1
    const move = dir.current * baseSpeed * (delta / 1000) * (1 + Math.abs(b)) * hold.current
    // the track holds two copies, so wrapping at -50% is seamless
    let v = x.get() + move
    if (v <= -50) v += 50
    if (v > 0) v -= 50
    x.set(v)
  })
  const tx = useTransform(x, (v) => `${v}%`)

  return (
    <div
      className="overflow-hidden"
      onPointerEnter={() => (holdTarget.current = 0)}
      onPointerLeave={() => (holdTarget.current = 1)}
      onPointerDown={() => (holdTarget.current = 0)}
      onPointerUp={(e) => e.pointerType !== 'mouse' && window.setTimeout(() => (holdTarget.current = 1), 2500)}
    >
      <motion.div style={{ x: tx }} className="flex w-max">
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
  const half = Math.ceil(items.length / 2)
  const full = Math.floor(GOOGLE_REVIEWS.rating)
  const part = GOOGLE_REVIEWS.rating - full

  return (
    <section aria-label="Google reviews" className="relative overflow-hidden bg-ink-950 py-24 md:py-36">
      <div aria-hidden className="absolute left-1/2 top-1/2 h-[50vmax] w-[80vmax] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(123_53_238/0.22),transparent)] blur-2xl" />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-12">
        <div className="grid gap-10 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <Kicker>Google reviews</Kicker>
            <StaggerText
              as="h2"
              className="display mt-6 text-[2.1rem] min-[400px]:text-[2.4rem] sm:text-6xl lg:text-[5rem]"
              text={'Loved across\n*Thanjavur.*'}
            />
          </div>
          <Reveal className="md:col-span-5 md:justify-self-end">
            <a
              href={GOOGLE_REVIEWS.href}
              target="_blank"
              rel="noreferrer"
              className="glass group flex items-center gap-5 p-5 pr-6 transition-colors hover:border-glow/50"
            >
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-ivory">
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
                <span className="mt-1.5 flex items-center gap-1.5 text-sm text-muted group-hover:text-text">
                  <span className="sr-only">Rated {GOOGLE_REVIEWS.rating} out of 5 from </span>
                  {GOOGLE_REVIEWS.count} reviews on Google <ArrowUpRight size={14} aria-hidden />
                </span>
              </span>
            </a>
          </Reveal>
        </div>
      </div>

      <div
        className="relative mt-14 md:mt-20"
        style={{
          maskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)',
          WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)',
        }}
      >
        {reduce ? (
          <ul className="flex snap-x gap-5 overflow-x-auto px-6 pb-4 md:px-12">
            {items.map((r) => (
              <li key={r.name} className="flex snap-start">
                <ReviewCard r={r} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col gap-5">
            <VelocityRow items={items.slice(0, half)} baseSpeed={-1.6} />
            <VelocityRow items={items.slice(half)} baseSpeed={1.6} />
          </div>
        )}
      </div>
    </section>
  )
}
