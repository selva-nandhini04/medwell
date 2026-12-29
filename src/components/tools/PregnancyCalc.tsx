import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { DAY, MILESTONES, fmtLong, iso, parseISO, pregnancyOf, todayUTC, trimesterOf, type DatingMode, type Pregnancy } from '../../data/tools'
import { Cta } from '../fx/Cta'
import { Panel, Sources } from './CycleTool'

const today = todayUTC()
const sample = () => ({ ...pregnancyOf('lmp', today - 171 * DAY, { cycle: 28 }, today), demo: true })
const MODES: [DatingMode, string][] = [
  ['lmp', 'Last period'],
  ['edd', 'Due date'],
  ['scan', 'Ultrasound'],
  ['ivf', 'IVF'],
]
const JUMPS = [4, 8, 12, 20, 28, 36, 40]
const input = 'h-12 w-full rounded-xl border border-brand/15 bg-ink-950 px-4 text-base outline-none focus:border-brand'

export function PregnancyCalc() {
  const [mode, setMode] = useState<DatingMode>('lmp')
  const [date, setDate] = useState('')
  const [cycle, setCycle] = useState(28)
  const [weeks, setWeeks] = useState('')
  const [days, setDays] = useState(0)
  const [age, setAge] = useState(5)
  const [error, setError] = useState('')
  const [r, setR] = useState<Pregnancy & { demo?: boolean }>(sample)
  const [week, setWeek] = useState(Math.floor(r.elapsed / 7))
  const [playing, setPlaying] = useState(false)
  const [status, setStatus] = useState('')
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!playing) return
    const t = window.setInterval(() => setWeek((w) => (w >= 40 ? (setPlaying(false), 40) : w + 1)), 600)
    return () => window.clearInterval(t)
  }, [playing])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const d = parseISO(date)
    if (!d) return setError('Please enter a valid date.')
    try {
      const res = pregnancyOf(mode, d, { cycle, weeks: weeks === '' ? NaN : +weeks, days, age }, today)
      setError('')
      setR(res)
      setPlaying(false)
      setWeek(Math.min(40, Math.floor(res.elapsed / 7)))
      if (innerWidth < 900) panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } catch (err) {
      setError((err as Error).message)
    }
  }
  const reset = () => {
    setMode('lmp')
    setDate('')
    setError('')
    const s = sample()
    setR(s)
    setWeek(Math.floor(s.elapsed / 7))
  }

  const d = r.elapsed
  const w = Math.floor(d / 7)
  const pc = Math.min(100, Math.max(0, (d / 280) * 100))
  const stage = MILESTONES.filter((s) => s[0] <= week).at(-1)!
  const copy = async () => {
    const s = `${r.demo ? 'Example — ' : ''}Medwell pregnancy estimate\nEstimated due date: ${fmtLong(r.edd)}\nGestational age: ${w} weeks ${d % 7} days\nDating method: ${r.method}\nAs of ${fmtLong(today)}\nEstimates only; confirm with your obstetrician.`
    try {
      await navigator.clipboard.writeText(s)
      setStatus('Summary copied.')
    } catch {
      setStatus('Clipboard unavailable. Please copy the dates manually.')
    }
  }

  return (
    <>
      <section id="calculator" className="bg-ink-950 py-20 md:py-28">
        <div className="mx-auto w-full max-w-[1240px] px-6 md:px-12">
          <p className="kicker">Pregnancy calculator</p>
          <h2 className="mt-3 text-[clamp(2rem,4vw,3.2rem)] leading-[1.08] font-semibold">Calculate your pregnancy</h2>
          <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-text/70">Choose the information you have. We will estimate your due date and how far along you are.</p>

          <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:gap-10">
            <Panel className="lg:col-span-5">
              <div className="grid grid-cols-4 gap-1 rounded-2xl bg-ink-950 p-1" role="tablist">
                {MODES.map(([m, l]) => (
                  <button key={m} type="button" role="tab" aria-selected={m === mode} onClick={() => (setMode(m), setError(''))} className={`rounded-xl px-2 py-2.5 text-xs font-semibold transition sm:text-sm ${m === mode ? 'bg-brand text-[#fff] shadow' : 'text-text/65 hover:text-brand'}`}>
                    {l}
                  </button>
                ))}
              </div>
              <form onSubmit={submit} className="mt-8 grid gap-6">
                <label className="grid gap-2">
                  <span className="text-sm font-semibold">
                    {{ lmp: 'First day of your last menstrual period', edd: 'Your estimated due date', scan: 'Date of ultrasound', ivf: 'Embryo transfer date' }[mode]}
                  </span>
                  <input type="date" required max={mode === 'edd' ? undefined : iso(today)} value={date} onChange={(e) => setDate(e.target.value)} className={input} />
                  <small className="text-xs text-text/55">
                    {{ lmp: 'Select the first day of bleeding, not the last.', edd: 'Use the due date given by your obstetrician.', scan: 'Use the date of your dating scan.', ivf: 'Use your fertility clinic’s transfer record.' }[mode]}
                  </small>
                </label>
                {mode === 'lmp' && (
                  <label className="grid gap-2">
                    <span className="text-sm font-semibold">Usual cycle length (days)</span>
                    <input type="number" min={20} max={44} value={cycle} onChange={(e) => setCycle(+e.target.value)} className={input} />
                    <small className="text-xs text-text/55">For regular cycles only. The standard estimate uses 28 days.</small>
                  </label>
                )}
                {mode === 'scan' && (
                  <div className="grid grid-cols-2 gap-4">
                    <label className="grid gap-2">
                      <span className="text-sm font-semibold">Weeks at scan</span>
                      <input type="number" required min={0} max={42} placeholder="12" value={weeks} onChange={(e) => setWeeks(e.target.value)} className={input} />
                    </label>
                    <label className="grid gap-2">
                      <span className="text-sm font-semibold">Additional days</span>
                      <input type="number" min={0} max={6} value={days} onChange={(e) => setDays(+e.target.value)} className={input} />
                    </label>
                  </div>
                )}
                {mode === 'ivf' && (
                  <label className="grid gap-2">
                    <span className="text-sm font-semibold">Embryo age at transfer</span>
                    <select value={age} onChange={(e) => setAge(+e.target.value)} className={input}>
                      <option value={3}>Day 3 embryo</option>
                      <option value={5}>Day 5 blastocyst</option>
                      <option value={6}>Day 6 blastocyst</option>
                    </select>
                  </label>
                )}
                {error && <p role="alert" className="text-sm text-[#b3261e]">{error}</p>}
                <div className="flex flex-wrap items-center gap-4">
                  <button type="submit" className="cta">
                    <span>Calculate my journey</span>
                  </button>
                  <button type="button" onClick={reset} className="text-sm font-semibold text-brand hover:underline">
                    Reset
                  </button>
                </div>
                <p className="flex items-start gap-2 text-xs leading-relaxed text-text/55">
                  <span aria-hidden>◎</span> Your dates stay on this device. Nothing is saved or sent.
                </p>
              </form>
            </Panel>

            <div ref={panel} className="scroll-mt-24 lg:col-span-7">
              <Panel className="h-full">
                <p className="text-xs font-semibold tracking-[0.16em] text-brand uppercase">{r.demo ? 'Example' : 'Your estimate'} · your 40-week journey</p>
                <div className="mt-6 grid items-center gap-8 sm:grid-cols-[auto_1fr]">
                  {/* progress ring */}
                  <div className="relative mx-auto size-48">
                    <svg viewBox="0 0 100 100" className="size-full -rotate-90">
                      <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(65,32,169,0.1)" strokeWidth="6" />
                      <motion.circle cx="50" cy="50" r="44" fill="none" stroke="#4120a9" strokeWidth="6" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: pc / 100 }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
                    </svg>
                    <div className="absolute inset-0 grid place-items-center text-center">
                      <div>
                        <p className="text-5xl font-semibold text-brand">{w}</p>
                        <p className="text-xs text-text/60">
                          weeks + {d % 7} {d % 7 === 1 ? 'day' : 'days'}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-brand">{trimesterOf(d)}</p>
                    <p className="mt-4 text-xs text-text/55">Estimated due date</p>
                    <p className="text-2xl font-semibold">{fmtLong(r.edd)}</p>
                    <p className="mt-1 text-sm text-text/65">
                      {d < 280 ? `${280 - d} days to go` : d === 280 ? 'Today is your estimated due date' : `${d - 280} days past the estimated due date`}
                    </p>
                    <p className="mt-4 text-xs text-text/55">
                      {Math.round(pc)}% · dated by {r.method.toLowerCase()} · {r.note}
                      {d > 280 && ' Contact your maternity team for guidance.'}
                    </p>
                  </div>
                </div>
                {/* trimester bar */}
                <div className="mt-10">
                  <div className="relative flex h-3 overflow-hidden rounded-full">
                    <span className="h-full w-[35%] bg-[#e3d5f8]" />
                    <span className="h-full w-[35%] bg-[#c9b3f1]" />
                    <span className="h-full w-[30%] bg-[#a98ae6]" />
                    <motion.span className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-[#fff] bg-brand shadow" initial={{ left: '0%' }} animate={{ left: `${pc}%` }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
                  </div>
                  <div className="mt-3 grid grid-cols-[35%_35%_30%] text-xs text-text/55">
                    <span>First trimester</span>
                    <span>Second</span>
                    <span>Third · 40 wk</span>
                  </div>
                </div>
                <dl className="mt-8 grid gap-4 border-t border-brand/10 pt-6 sm:grid-cols-2">
                  {(
                    [
                      [14, 'Second trimester begins'],
                      [28, 'Third trimester begins'],
                      [37, '37 weeks'],
                      [40, 'Estimated due date'],
                    ] as const
                  ).map(([wk, t]) => (
                    <div key={t} className="flex items-baseline justify-between gap-4 rounded-xl bg-ink-950 px-4 py-3">
                      <dt className="text-sm text-text/65">{t}</dt>
                      <dd className="text-sm font-semibold">{fmtLong(r.start + wk * 7 * DAY)}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-6 flex items-center gap-4">
                  <button type="button" onClick={copy} className="ghost-btn">
                    Copy summary
                  </button>
                  <span aria-live="polite" className="text-xs text-text/55">
                    {status}
                  </span>
                </div>
              </Panel>
            </div>
          </div>
        </div>
      </section>

      {/* milestones */}
      <section className="bg-ink-900 py-20 md:py-28">
        <div className="mx-auto w-full max-w-[1240px] px-6 md:px-12">
          <p className="kicker">Explore the milestones</p>
          <h2 className="mt-3 text-[clamp(2rem,4vw,3.2rem)] leading-[1.08] font-semibold">From the first heartbeat to hello.</h2>
          <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-text/70">Move through the weeks of pregnancy. This is a general guide, not an assessment of your baby’s development.</p>
          <Panel className="mt-12">
            <div className="grid gap-10 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:items-center">
              <div className="relative mx-auto grid aspect-square w-full max-w-[18rem] place-items-center">
                <span aria-hidden className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_35%_35%,#efe6fc,#d9c8f5_55%,transparent_72%)] blur-md" />
                <span aria-hidden className="absolute inset-[18%] rounded-full bg-[radial-gradient(circle_at_60%_60%,#f3d3dc,transparent_70%)] opacity-70 blur-lg" />
                <div className="relative text-center">
                  <p className="text-7xl font-semibold text-brand">{week}</p>
                  <p className="text-xs tracking-[0.2em] text-text/55 uppercase">weeks</p>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold tracking-[0.16em] text-brand uppercase">{week === 40 ? 'Estimated due date' : trimesterOf(week * 7)}</p>
                <motion.h3 key={stage[1]} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-3xl font-semibold">
                  {stage[1]}
                </motion.h3>
                <p className="mt-4 leading-relaxed text-text/70">{stage[2]}</p>
                <p className="mt-4 text-sm text-text/55">
                  {r.demo ? 'Example date: ' : `Estimated week ${week} begins: `}
                  {fmtLong(r.start + week * 7 * DAY)}
                </p>
              </div>
            </div>
            <input type="range" min={0} max={40} value={week} onChange={(e) => (setPlaying(false), setWeek(+e.target.value))} aria-label="Week of pregnancy" className="mt-10 w-full accent-[#4120a9]" />
            <div className="mt-6 flex flex-wrap items-center gap-2">
              {JUMPS.map((j) => (
                <button key={j} type="button" onClick={() => (setPlaying(false), setWeek(j))} aria-pressed={j === week} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${j === week ? 'bg-brand text-[#fff]' : 'bg-ink-950 text-text/65 hover:text-brand'}`}>
                  {j} wk
                </button>
              ))}
              <span className="flex-1" />
              <button type="button" onClick={() => (setPlaying(false), setWeek(Math.min(40, w)))} className="text-sm font-semibold text-brand hover:underline">
                Back to my week
              </button>
              <button type="button" onClick={() => (week >= 40 && setWeek(0), setPlaying((p) => !p))} className="ghost-btn">
                {playing ? 'Pause journey' : 'Play 40-week journey'}
              </button>
            </div>
          </Panel>
          <Panel className="mt-10 md:flex md:items-center md:justify-between md:gap-10">
            <div>
              <h3 className="text-xl font-semibold">Important to know</h3>
              <p className="mt-3 max-w-[70ch] leading-relaxed text-text/70">
                This calculator estimates dates; it does not confirm pregnancy, fetal health or the date of birth. Estimates from the last period assume regular cycles. Your obstetrician may confirm or revise dating using an early ultrasound or IVF records. If your due date has passed, contact your maternity team.
              </p>
            </div>
            <div className="mt-6 shrink-0 md:mt-0">
              <Cta href="/contact/">Book antenatal care</Cta>
            </div>
          </Panel>
        </div>
      </section>

      <Sources items={['Dating references: NHS due date calculator · ACOG/SMFM dating guidance.', 'Due date = start of gestation + 280 days. From a last period, the start is adjusted by (cycle length − 28) days; from IVF, it is the transfer date minus (14 + embryo age) days.']} />
    </>
  )
}
