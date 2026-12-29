import { motion, useScroll, useTransform, type MotionValue } from 'motion/react'
import { useRef } from 'react'
import { usePrefersReducedMotion } from '../lib/hooks'
import { StaggerText } from './fx/Text'

/*
 * Patient Stories opening: a mother in her chair, and around her a ring of twelve stages of a
 * baby's growth, from the first cell to a baby ready to be born. They light up one by one, in
 * order, as the page scrolls: from the bottom left, over the top, to the bottom right.
 * The photograph (plate-v2, made by scripts/cut-ring.py) has its own ring taken away; the tiles
 * are drawn here, each holding one stage (public/img/stories/babies/b1..b12).
 */

const W = 1199
const H = 1489
const CX = 599
const CY = 658
const N = 12
// the arc the ring spans, in degrees (0 = right, counter-clockwise): the same band as the
// photograph's own ring, so the tiles cover where it was
const A_START = 234
const A_END = -54
const SPAN = (A_START - A_END) / N
const GAP = 1.4
const RI = 322 // inner edge of the tiles
const RB = 356 // the brighter band along their inner edge
const RO = 532 // outer edge
const RM = 446 // where each stage sits
const VIOLET = '#0b0616'

const pt = (a: number, r: number) => {
  const t = (a * Math.PI) / 180
  return [CX + r * Math.cos(t), CY - r * Math.sin(t)]
}
function wedge(a0: number, a1: number, r0: number, r1: number) {
  const f = (a: number, r: number) => pt(a, r).map((v) => v.toFixed(1)).join(' ')
  // a0 > a1: drawn clockwise along the outer edge
  return `M${f(a0, r0)} L${f(a0, r1)} A${r1} ${r1} 0 0 1 ${f(a1, r1)} L${f(a1, r0)} A${r0} ${r0} 0 0 0 ${f(a0, r0)} Z`
}

function Tile({ p, i }: { p: MotionValue<number>; i: number }) {
  const a0 = A_START - i * SPAN - GAP / 2
  const a1 = A_START - (i + 1) * SPAN + GAP / 2
  const mid = (a0 + a1) / 2
  const [bx, by] = pt(mid, RM)
  // the stages grow as they go round: a cell is small in its tile, a baby fills it
  const size = 150 + (i / (N - 1)) * 70
  // each tile has its own short window of the scroll; they overlap a little so the sweep flows
  const start = 0.04 + (i / N) * 0.52
  const opacity = useTransform(p, [start, start + 0.07], [0, 1])
  // it lights with a brief flare, then settles
  const flare = useTransform(p, [start, start + 0.05, start + 0.14], [0, 1, 0.35])
  const scale = useTransform(p, [start, start + 0.08], [0.9, 1])
  const d = wedge(a0, a1, RI, RO)
  return (
    <motion.g style={{ opacity }}>
      <motion.path d={d} fill="none" stroke="#7b35ee" strokeWidth={26} filter="url(#ring-glow)" style={{ opacity: flare }} />
      <path d={d} fill="url(#ring-glass)" stroke="rgba(214,196,255,0.9)" strokeWidth={2.2} />
      <path d={wedge(a0, a1, RI, RB)} fill="rgba(150,110,240,0.5)" />
      <clipPath id={`ring-clip-${i}`}>
        <path d={d} />
      </clipPath>
      <g clipPath={`url(#ring-clip-${i})`}>
        <motion.image
          href={`/img/stories/babies/b${i + 1}.webp`}
          x={bx - size / 2}
          y={by - size / 2}
          width={size}
          height={size}
          preserveAspectRatio="xMidYMid meet"
          style={{ scale, transformBox: 'fill-box', transformOrigin: 'center', }}
          filter="url(#ring-tint)"
        />
      </g>
    </motion.g>
  )
}

export function RingHero({ title, intro }: { title: string; intro: string }) {
  const ref = useRef<HTMLElement>(null)
  const reduced = usePrefersReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const p = useTransform(scrollYProgress, (v) => (reduced ? 1 : v))
  // then the light page rises as a glowing arch and carries the visitor on; it stops part-way up
  // so the stories below follow straight on, with no empty screen
  const arch = useTransform(p, [0.66, 1], ['105svh', '38svh'])
  const glow = useTransform(p, [0.66, 0.74], [0, 1])
  const cue = useTransform(p, [0, 0.06], [1, 0])

  return (
    <section ref={ref} aria-label="Patient stories" className="relative h-[320svh]" style={{ background: VIOLET }}>
      <div
        className="sticky top-0 h-svh overflow-hidden"
        style={{ background: VIOLET }}
      >
        {/* the bar above stays white while it is over the dark part (the arch never rises past 38svh) */}
        <div aria-hidden data-nav-dark className="pointer-events-none absolute inset-x-0 top-0 h-[33svh]" />
        {/* the picture: right of the words on wide screens, above them on phones */}
        <div className="absolute inset-x-0 bottom-[38svh] top-16 md:inset-y-0 md:left-auto md:right-0 md:top-[4.5rem] md:w-[60%]">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="xMidYMax meet"
            className="absolute inset-0 h-full w-full"
            aria-hidden
          >
            <defs>
              <linearGradient id="ring-edge-g" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#fff" stopOpacity="0" />
                <stop offset="0.14" stopColor="#fff" stopOpacity="1" />
                <stop offset="0.88" stopColor="#fff" stopOpacity="1" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="ring-edge-v" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#fff" stopOpacity="0" />
                <stop offset="0.08" stopColor="#fff" stopOpacity="1" />
                <stop offset="0.9" stopColor="#fff" stopOpacity="1" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
              <mask id="ring-edge" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
                <rect width={W} height={H} fill="url(#ring-edge-g)" />
              </mask>
              <mask id="ring-edge-y" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
                <rect width={W} height={H} fill="url(#ring-edge-v)" />
              </mask>
              {/* frosted brand-purple glass, a little brighter towards the outer edge */}
              <radialGradient id="ring-glass" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={RO}>
                <stop offset="0.6" stopColor="#4120a9" stopOpacity="0.5" />
                <stop offset="1" stopColor="#7b35ee" stopOpacity="0.62" />
              </radialGradient>
              {/* every stage in the brand purple: luminance mapped from #4120a9 to lavender */}
              <filter id="ring-tint" colorInterpolationFilters="sRGB">
                <feColorMatrix type="matrix" values="0.143 0.480 0.048 0 0.255  0.160 0.539 0.054 0 0.125  0.072 0.241 0.024 0 0.663  0 0 0 1 0" />
              </filter>
              <filter id="ring-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="16" />
              </filter>
            </defs>
            <g mask="url(#ring-edge)">
              <g mask="url(#ring-edge-y)">
                <image href="/img/stories/plate-v2.webp" width={W} height={H} />
              </g>
            </g>
            {Array.from({ length: N }, (_, k) => (
              <Tile key={k} p={p} i={k} />
            ))}
          </svg>
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/5" style={{ background: `linear-gradient(0deg, ${VIOLET}, transparent)` }} />
        </div>

        <div className="relative mx-auto flex h-full max-w-[1400px] flex-col justify-end px-6 pb-16 md:justify-center md:px-12 md:pb-0">
          <div className="max-w-[34rem]">
            <div className="[&_h1]:!text-[#fff]">
              <StaggerText as="h1" animateOnMount delay={0.15} className="display t-hero" text={title} />
            </div>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="mt-[clamp(1rem,3.5vh,2rem)] max-w-[28rem] text-[1.02rem] font-light leading-relaxed md:text-lg"
              style={{ color: 'rgba(255,255,255,0.74)' }}
            >
              {intro}
            </motion.p>
          </div>
        </div>

        <motion.p
          aria-hidden
          style={{ opacity: cue, color: 'rgba(255,255,255,0.55)' }}
          className="pointer-events-none absolute bottom-7 left-[max(1.5rem,calc((100vw-1400px)/2+3rem))] hidden text-[0.78rem] font-medium md:block"
        >
          Scroll to watch her baby grow
        </motion.p>

        {/* the arch: the light page with a soft violet glow along its curved edge */}
        <motion.div
          aria-hidden
          style={{ y: arch }}
          className="pointer-events-none absolute left-[-110%] top-0 h-[260svh] w-[320%] rounded-[50%] bg-ink-950 blur-[14px] will-change-transform md:left-[-35%] md:w-[170%]"
        >
          <motion.div
            style={{
              opacity: glow,
              boxShadow: '0 -60px 140px 60px rgba(123,53,238,0.5), 0 -14px 46px 6px rgba(214,92,246,0.6)',
            }}
            className="absolute inset-0 rounded-[50%]"
          />
        </motion.div>
      </div>
    </section>
  )
}
