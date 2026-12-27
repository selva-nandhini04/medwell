import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react'
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import {
  careFor,
  checkpointFor,
  FIRST_WEEK,
  LAST_WEEK,
  measuresAt,
  TRIMESTERS,
  trimesterOf,
} from '../data/pregnancy'
import { scrollToY } from '../lib/scroll'
import { tick } from '../lib/haptics'
import { chimeSound, isMuted, onMutedChange, setMuted, tickSound } from '../lib/sound'
import { Volume2, VolumeX } from 'lucide-react'
import { Photo } from './fx/Photo'

/*
 * The ring lives in the photograph's own coordinate space (a 1000 × 1368 box, the photo's
 * aspect), so it stays wrapped around the belly however the photo is scaled or cropped.
 */
const VB_W = 1000
const VB_H = 1368
const CX = 530 // belly centre
const CY = 790
const A = 640 // ring radius across: wider than the photograph, so it sweeps past her
const B = 124 // ring radius in depth (the tilt)
const BAND = 84 // band height
// the ring draws on its own layer, PAD units wider than the photo on each side
const PAD = 340
const RING_W = VB_W + 2 * PAD
const STEP = (8 * Math.PI) / 180 // one week of turn
/** the ring's geometry, for the Living Thread that wraps it (ThreadStory) */
export const RING_GEOM = { VB_W, VB_H, CX, CY, A, B, BAND, PAD, RING_W } as const

const clampWeek = (w: number) => Math.min(LAST_WEEK, Math.max(FIRST_WEEK, w))
const pct = (x: number, y: number) => `${(((x + PAD) / RING_W) * 100).toFixed(2)}% ${((y / VB_H) * 100).toFixed(2)}%`

/** A face of the band (front: θ 0→π, back: π→2π) as a CSS polygon, for the frosted glass. */
function bandPolygon(from: number, to: number, steps = 40) {
  const top: string[] = []
  const bottom: string[] = []
  for (let i = 0; i <= steps; i++) {
    const t = from + ((to - from) * i) / steps
    const x = CX + A * Math.cos(t)
    const y = CY + B * Math.sin(t)
    top.push(pct(x, y - BAND / 2))
    bottom.unshift(pct(x, y + BAND / 2))
  }
  return `polygon(${[...top, ...bottom].join(',')})`
}
const FRONT = bandPolygon(0, Math.PI)
const BACK = bandPolygon(Math.PI, Math.PI * 2)

function fmtLength(cm: number) {
  return cm < 1 ? `${Math.max(1, Math.round(cm * 10))} mm` : `${cm.toFixed(1)} cm`
}
function fmtWeight(g: number) {
  if (g < 1) return '< 1 g'
  if (g < 1000) return `${Math.round(g)} g`
  return `${(g / 1000).toFixed(2)} kg`
}

function Ring({ week }: { week: number }) {
  const ticks = []
  for (let w = 1; w <= LAST_WEEK; w++) {
    const off = w - week
    if (Math.abs(off) > 22) continue
    const th = Math.PI / 2 - off * STEP
    const s = Math.sin(th)
    const d = (s + 1) / 2 // 0 at the back, 1 at the front
    const x = CX + A * Math.cos(th)
    const y = CY + B * s
    const major = w % 4 === 0 || w === 13 || w === 27
    const len = BAND * (major ? 0.34 : 0.2) * (0.45 + 0.55 * d)
    const op = 0.12 + 0.88 * d * d
    const showLabel = s > 0.58 && Math.abs(off) > 0.85
    ticks.push(
      <g key={w} opacity={op}>
        <line x1={x} x2={x} y1={y + 6} y2={y + 6 + len} stroke="#4120a9" strokeOpacity={0.75} strokeWidth={major ? 3 : 2} strokeLinecap="round" />
        {showLabel && (
          <text
            x={x}
            y={y - 6}
            textAnchor="middle"
            fill="#21124f"
            style={{ font: `${major ? 600 : 400} ${Math.round(22 + 8 * d)}px Archivo Narrow, Arial Narrow, sans-serif` }}
          >
            {w}
          </text>
        )}
      </g>,
    )
  }
  const shown = Math.round(clampWeek(week))
  const tri = TRIMESTERS[trimesterOf(shown)]

  return (
    <div aria-hidden data-thread-obj="ring" className="pointer-events-none absolute top-0 h-full" style={{ left: `${(-PAD / VB_W) * 100}%`, width: `${(RING_W / VB_W) * 100}%` }}>
      {/* back face, behind and above */}
      <div aria-hidden className="absolute inset-0 bg-white/[0.06]" style={{ clipPath: BACK }} />
      {/* front face: frosted glass, brightest where it faces you */}
      <div
        aria-hidden
        data-ring-face="front"
        className="absolute inset-0 backdrop-blur-[6px]"
        style={{
          clipPath: FRONT,
          background:
            'linear-gradient(90deg, rgba(255,255,255,0.35) 6%, rgba(255,255,255,0.62) 32%, rgba(255,255,255,0.78) 50%, rgba(255,255,255,0.62) 68%, rgba(255,255,255,0.35) 94%)',
        }}
      />
      <svg aria-hidden viewBox={`${-PAD} 0 ${RING_W} ${VB_H}`} className="absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <linearGradient id="pw-bubble" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#4120a9" />
            <stop offset="1" stopColor="#7b35ee" />
          </linearGradient>
          <filter id="pw-glow" x="-1" y="-1" width="3" height="3">
            <feGaussianBlur stdDeviation="18" />
          </filter>
        </defs>
        {/* band edges */}
        {[-1, 1].map((k) => (
          <path
            key={k}
            d={`M ${CX - A} ${CY + (k * BAND) / 2} A ${A} ${B} 0 0 0 ${CX + A} ${CY + (k * BAND) / 2}`}
            fill="none"
            stroke="rgba(65,32,169,0.35)"
            strokeWidth="2"
          />
        ))}
        {[-1, 1].map((k) => (
          <path
            key={`b${k}`}
            d={`M ${CX - A} ${CY + (k * BAND) / 2} A ${A} ${B} 0 0 1 ${CX + A} ${CY + (k * BAND) / 2}`}
            fill="none"
            stroke="rgba(65,32,169,0.14)"
            strokeWidth="1.5"
          />
        ))}
        {ticks}
        {/* trimester label riding the band */}
        <text
          x={CX}
          y={CY - B - BAND / 2 - 16}
          textAnchor="middle"
          fill="rgba(246,241,236,0.85)"
          style={{ font: '600 22px Archivo Narrow, Arial Narrow, sans-serif', letterSpacing: '0.28em', textTransform: '' }}
        >
          {tri.name}
        </text>
        {/* the current week */}
        <circle cx={CX} cy={CY + B} r="62" fill="#7b35ee" opacity="0.25" filter="url(#pw-glow)" />
        <circle cx={CX} cy={CY + B} r="44" fill="url(#pw-bubble)" stroke="rgba(246,241,236,0.8)" strokeWidth="2.5" />
        <text
          x={CX}
          y={CY + B + 13}
          textAnchor="middle"
          fill="#f6f1ec"
          style={{ font: '700 38px Archivo Narrow, Arial Narrow, sans-serif' }}
        >
          {shown}
        </text>
      </svg>
    </div>
  )
}

function Swap({ k, children, className = '' }: { k: string | number; children: ReactNode; className?: string }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={k}
        initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}

/**
 * Pregnancy, week by week. A frosted band circles the mother's belly like a dial; scrolling
 * (or dragging the band sideways, or the arrow keys) turns it through the forty weeks, and the
 * glass panels around it follow: baby's size and weight, the week's milestone, the trimester,
 * and the check-ups usually due.
 */
export function PregnancyWeeks() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const toWeek = (p: number) => FIRST_WEEK + Math.min(1, Math.max(0, p)) * (LAST_WEEK - FIRST_WEEK)
  const [week, setWeek] = useState(() => toWeek(scrollYProgress.get()))
  useMotionValueEvent(scrollYProgress, 'change', (p) => setWeek(toWeek(p)))

  const orbA = useTransform(scrollYProgress, [0, 1], ['-10%', '25%'])
  const orbB = useTransform(scrollYProgress, [0, 1], ['15%', '-20%'])

  const shown = Math.round(week)
  const cp = checkpointFor(shown)
  const m = measuresAt(shown)
  const triIdx = trimesterOf(shown)
  const tri = TRIMESTERS[triIdx]
  const care = careFor(shown)

  // a click of the dial for every week it turns: a haptic tick and a soft sound, and a
  // chime as it crosses into a new trimester
  const last = useRef({ week: shown, tri: triIdx, at: 0 })
  useEffect(() => {
    const l = last.current
    if (shown === l.week) return
    const newTri = triIdx !== l.tri
    l.week = shown
    l.tri = triIdx
    const now = performance.now()
    if (now - l.at < 45) return // a fast fling: don't buzz continuously
    l.at = now
    tick(newTri)
    if (newTri) chimeSound()
    else tickSound((shown - FIRST_WEEK) / (LAST_WEEK - FIRST_WEEK))
  }, [shown, triIdx])
  const muted = useSyncExternalStore(onMutedChange, isMuted)

  // a week's position on the page, so dragging or keys can turn the ring by scrolling
  const weekToY = (w: number) => {
    const el = ref.current!
    const top = el.getBoundingClientRect().top + window.scrollY
    return top + ((clampWeek(w) - FIRST_WEEK) / (LAST_WEEK - FIRST_WEEK)) * (el.offsetHeight - window.innerHeight)
  }
  const drag = useRef<{ x: number; w: number; perWeek: number; id: number } | null>(null)
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    drag.current = { x: e.clientX, w: week, perWeek: (r.width / 2) * Math.sin(STEP), id: e.pointerId }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    scrollToY(weekToY(d.w - (e.clientX - d.x) / d.perWeek), true)
  }
  const onUp = () => {
    if (!drag.current) return
    drag.current = null
    scrollToY(weekToY(Math.round(week)))
  }
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
    if (step) {
      e.preventDefault()
      scrollToY(weekToY(shown + step))
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      scrollToY(weekToY(e.key === 'Home' ? FIRST_WEEK : LAST_WEEK))
    }
  }

  const babyCard = (
    <div className="glass p-5 wide:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="label !text-glow">Your baby</p>
        <p className="text-xs font-medium text-text/60">{tri.name}</p>
      </div>
      <p className="mt-2 text-[1.35rem] font-semibold leading-tight wide:text-2xl">
        Week {shown}
      </p>
      <Swap k={cp.week} className="mt-1 text-sm text-text/75">
        About the size of <span className="font-semibold text-text">{cp.compare}</span>
      </Swap>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <div className="glass-tile px-4 py-3">
          <p className="text-[0.65rem] font-medium text-text/55">Length</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">{fmtLength(m.lengthCm)}</p>
        </div>
        <div className="glass-tile px-4 py-3">
          <p className="text-[0.65rem] font-medium text-text/55">Weight</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">{fmtWeight(m.weightG)}</p>
        </div>
      </div>
      <Swap k={`m${cp.week}`} className="mt-4 min-h-[2.6em] text-[0.9rem] leading-snug text-text/85 [@media(max-height:700px)]:hidden wide:[@media(max-height:700px)]:block">
        {cp.milestone}
      </Swap>
      <p className="mt-3 text-[0.62rem] leading-snug text-text/45 wide:hidden">Approximate averages; every pregnancy is different.</p>
    </div>
  )

  return (
    <section
      id="pregnancy"
      ref={ref}
      aria-labelledby="pregnancy-title"
      className="relative h-[460svh] bg-ink-950"
    >
      <div className="sticky top-0 h-svh overflow-hidden">
        {/* coloured light for the glass to frost */}
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_55%,#efe8f9_0%,#fbfaf8_75%)]" />
        <motion.div
          aria-hidden
          style={{ y: orbA }}
          className="absolute -left-[10%] top-[10%] h-[55vmax] w-[55vmax] rounded-full bg-[radial-gradient(circle,rgb(123_53_238/0.10),transparent_65%)] blur-2xl"
        />
        <motion.div
          aria-hidden
          style={{ y: orbB }}
          className="absolute -right-[12%] top-[30%] h-[50vmax] w-[50vmax] rounded-full bg-[radial-gradient(circle,rgb(214_92_246/0.10),transparent_65%)] blur-2xl"
        />

        <div className="relative mx-auto grid h-full max-w-[1400px] grid-rows-[auto_minmax(0,1fr)_auto] gap-3 px-5 pb-24 pt-[5.25rem] [grid-template-areas:'head'_'stage'_'baby'] wide:grid-cols-[minmax(0,3.2fr)_minmax(0,5fr)_minmax(0,3.2fr)] wide:grid-rows-[auto_minmax(0,1fr)] wide:gap-x-8 wide:px-12 wide:pb-10 wide:[grid-template-areas:'head_stage_side'_'baby_stage_side']">
          {/* heading */}
          <div className="relative z-10 [grid-area:head] wide:self-end">
            <div className="flex items-center justify-between gap-4">
              <p className="kicker">Week by week</p>
              <button
                type="button"
                onClick={() => setMuted(!muted)}
                aria-pressed={!muted}
                aria-label={muted ? 'Turn ring sounds on' : 'Turn ring sounds off'}
                title={muted ? 'Sound off' : 'Sound on'}
                className="orb orb--still h-9 w-9 shrink-0 backdrop-blur-md"
              >
                {muted ? <VolumeX size={15} aria-hidden /> : <Volume2 size={15} aria-hidden />}
              </button>
            </div>
            <h2 id="pregnancy-title" className="display mt-3 text-[1.6rem] wide:mt-5 wide:text-[clamp(1.8rem,3vw,3rem)]">
              Your pregnancy, <em className="stroke-text">week by week.</em>
            </h2>
          </div>

          {/* the mother and the ring */}
          <div className="relative min-h-0 [grid-area:stage]">
            <div data-thread="stage" className="absolute left-1/2 top-1/2 aspect-[1000/1368] w-[min(76vw,calc(100%*0.95))] -translate-x-[53%] -translate-y-[54%] wide:w-auto wide:h-[min(96%,900px)] wide:-translate-y-[55%]">
              <Photo
                name="mother-grass"
                alt="An expectant mother sitting in tall grass, hands cradling her belly"
                sizes="(max-width: 768px) 120vw, 40vw"
                className="absolute inset-0 h-full w-full object-cover [mask-image:radial-gradient(ellipse_48%_44%_at_53%_54%,#000_58%,transparent_100%)]"
              />
              <Ring week={week} />
              {/* the band is the control: drag it sideways, or focus it and use the arrow keys */}
              <div
                role="slider"
                tabIndex={0}
                aria-label="Week of pregnancy"
                aria-valuemin={FIRST_WEEK}
                aria-valuemax={LAST_WEEK}
                aria-valuenow={shown}
                aria-valuetext={`Week ${shown}, ${tri.name}`}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                onKeyDown={onKey}
                className="absolute cursor-grab touch-pan-y rounded-[50%] outline-offset-4 active:cursor-grabbing"
                style={{
                  left: `${((CX - A) / VB_W) * 100}%`,
                  width: `${((2 * A) / VB_W) * 100}%`,
                  top: `${((CY - B - BAND) / VB_H) * 100}%`,
                  height: `${((2 * B + 2 * BAND) / VB_H) * 100}%`,
                }}
              />
              {/* the Living Thread's lane through this pinned view: over the photo and the ring, under
                  the glass panels. ThreadStory (home page only) sizes it to the pinned view and draws it. */}
              <canvas aria-hidden data-thread-lane="pregnancy" className="pointer-events-none absolute left-0 top-0 h-0 w-0" />
            </div>
          </div>

          {/* baby panel: bottom on phones, left on wide screens */}
          <div className="[grid-area:baby] wide:self-start">{babyCard}</div>

          {/* trimester + care: wide screens only */}
          <div className="hidden flex-col justify-center gap-4 [grid-area:side] wide:flex">
            <div className="glass p-6">
              <div className="flex items-center justify-between">
                <p className="label !text-glow">Trimester</p>
                <p className="text-xs text-text/60">{tri.weeks}</p>
              </div>
              <p className="mt-2 text-xl font-semibold">{tri.name}</p>
              <div className="mt-4 grid grid-cols-3 gap-1.5" aria-hidden>
                {TRIMESTERS.map((t, i) => {
                  const fill = i < triIdx ? 1 : i > triIdx ? 0 : Math.min(1, (week - t.from + 1) / (t.to - t.from + 1))
                  return (
                    <span key={t.name} className="h-1.5 overflow-hidden rounded-full bg-white/10">
                      <span
                        className="block h-full rounded-full bg-gradient-to-r from-violet to-orchid"
                        style={{ width: `${Math.max(0, fill) * 100}%` }}
                      />
                    </span>
                  )
                })}
              </div>
              <Swap k={triIdx} className="mt-4 text-[0.9rem] leading-snug text-text/80">
                {tri.tip}
              </Swap>
            </div>

            <div className="glass p-6">
              <p className="label !text-glow">Care at Medwell</p>
              <Swap k={care.from}>
                <ul className="mt-3 grid gap-2">
                  {care.items.map((it) => (
                    <li key={it} className="glass-tile flex items-start gap-3 px-3.5 py-2.5 text-[0.88rem] leading-snug text-text/90">
                      <span aria-hidden className="mt-[0.45em] h-1.5 w-1.5 shrink-0 rounded-full bg-orchid shadow-[0_0_10px_#d65cf6]" />
                      {it}
                    </li>
                  ))}
                </ul>
              </Swap>
              <a href="#appointment" className="link-draw mt-5 text-glow">
                Plan your antenatal care
              </a>
            </div>
            <p className="px-1 text-[0.7rem] leading-snug text-text/45">
              Approximate averages for guidance. Every pregnancy is different; your doctor will tailor your care.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
