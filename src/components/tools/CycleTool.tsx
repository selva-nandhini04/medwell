import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import {
  CONSULT_CHECKLIST,
  DAY,
  METHOD_GROUPS,
  METHODS,
  PHASES,
  cycleOf,
  dayType,
  fmtLong,
  fmtShort,
  iso,
  parseISO,
  phaseOf,
  todayUTC,
  type DayType,
} from '../../data/tools'
import { Cta } from '../fx/Cta'

const today = todayUTC()
const example = () => cycleOf(today - 8 * DAY, 28, 5)

const DOT: Record<DayType, string> = {
  period: 'bg-[#e9b9c6] text-[#5a1f33]',
  fertile: 'bg-[#d9c8f5] text-brand',
  ovu: 'bg-brand text-[#fff] ring-4 ring-brand/20',
  other: 'bg-[#fff] text-text/55 ring-1 ring-brand/10',
}
const LEGEND: [DayType, string][] = [
  ['period', 'Period'],
  ['fertile', 'Estimated fertile'],
  ['ovu', 'Estimated ovulation'],
  ['other', 'Other days'],
]
// pastel washes behind each phase card
const WASH = ['#f3d3dc', '#e6dbfa', '#f6dccd', '#dfe9dd']

function Panel({ className = '', children }: { className?: string; children: React.ReactNode }) {
  return <div className={`rounded-[1.75rem] bg-[#fff] p-6 shadow-[0_1px_0_rgba(65,32,169,0.06),0_24px_60px_-30px_rgba(65,32,169,0.25)] ring-1 ring-brand/8 md:p-10 ${className}`}>{children}</div>
}

export function CycleTool() {
  const [lmp, setLmp] = useState('')
  const [length, setLength] = useState(28)
  const [bleed, setBleed] = useState(5)
  const [regular, setRegular] = useState<'yes' | 'no' | 'hormonal'>('yes')
  const [error, setError] = useState('')
  const [mode, setMode] = useState<'example' | 'personal' | 'illustration'>('example')
  const [reason, setReason] = useState('')
  const [c, setC] = useState(example)
  const [day, setDay] = useState(1)
  const [playing, setPlaying] = useState(false)
  const result = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!playing) return
    const t = window.setInterval(() => setDay((d) => (d >= c.length ? (setPlaying(false), d) : d + 1)), 650)
    return () => window.clearInterval(t)
  }, [playing, c.length])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const d = parseISO(lmp)
    if (!d || d > today) return setError('Please enter a valid past or present date.')
    setError('')
    setPlaying(false)
    setDay(1)
    if (regular !== 'yes') {
      setMode('illustration')
      setReason(regular === 'no' ? 'Irregular cycles can make ovulation difficult to estimate.' : 'Postpartum changes, breastfeeding and hormonal contraception can affect ovulation.')
      setC(example())
    } else {
      setMode('personal')
      setC(cycleOf(d, length, bleed))
    }
    if (matchMedia('(max-width: 900px)').matches) result.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const reset = () => {
    setLmp('')
    setLength(28)
    setBleed(5)
    setRegular('yes')
    setMode('example')
    setC(example())
    setDay(1)
    setError('')
  }

  const ph = PHASES[phaseOf(c, day)]
  const fertile = dayType(c, day) === 'fertile'
  const dateOf = (d: number) => c.lmp + (d - 1) * DAY
  const passed = mode === 'personal' && c.next < today

  return (
    <>
      {/* calculator */}
      <section id="calendar" className="bg-ink-950 py-20 md:py-28">
        <div className="mx-auto w-full max-w-[1240px] px-6 md:px-12">
          <p className="kicker">Know your cycle</p>
          <h2 className="mt-3 max-w-[22ch] text-[clamp(2rem,4vw,3.2rem)] leading-[1.08] font-semibold">My ovulation calendar</h2>
          <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-text/70">
            Enter the first day of your last period and your usual cycle length. We will illustrate an estimated fertile window.
          </p>

          <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:gap-10">
            <Panel className="lg:col-span-5">
              <form onSubmit={submit} className="grid gap-7">
                <label className="grid gap-2">
                  <span className="text-sm font-semibold">First day of last period</span>
                  <input type="date" required max={iso(today)} value={lmp} onChange={(e) => setLmp(e.target.value)} className="h-12 rounded-xl border border-brand/15 bg-ink-950 px-4 text-base outline-none focus:border-brand" />
                </label>
                {(
                  [
                    ['Usual cycle length', length, setLength, 21, 35],
                    ['Usual period length', bleed, setBleed, 2, 7],
                  ] as const
                ).map(([label, v, set, min, max]) => (
                  <label key={label} className="grid gap-3">
                    <span className="flex items-baseline justify-between text-sm font-semibold">
                      {label} <span className="font-normal text-brand">{v} days</span>
                    </span>
                    <input type="range" min={min} max={max} value={v} onChange={(e) => set(+e.target.value)} className="accent-[#4120a9]" />
                    <span className="flex justify-between text-xs text-text/45">
                      <span>{min} days</span>
                      <span>{max} days</span>
                    </span>
                  </label>
                ))}
                <fieldset className="grid gap-2">
                  <legend className="mb-2 text-sm font-semibold">Are your cycles usually regular?</legend>
                  {(
                    [
                      ['yes', 'Yes, generally predictable'],
                      ['no', 'No, or I’m not sure'],
                      ['hormonal', 'Postpartum, breastfeeding or using hormones'],
                    ] as const
                  ).map(([v, l]) => (
                    <label key={v} className={`flex cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-sm ring-1 transition ${regular === v ? 'bg-brand/6 ring-brand' : 'ring-brand/12 hover:ring-brand/30'}`}>
                      <input type="radio" name="regular" checked={regular === v} onChange={() => setRegular(v)} className="accent-[#4120a9]" />
                      {l}
                    </label>
                  ))}
                </fieldset>
                {error && <p role="alert" className="text-sm text-[#b3261e]">{error}</p>}
                <div className="flex flex-wrap items-center gap-4">
                  <button type="submit" className="cta">
                    <span>Calculate my cycle</span>
                  </button>
                  <button type="button" onClick={reset} className="text-sm font-semibold text-brand hover:underline">
                    Reset
                  </button>
                </div>
                <p className="flex items-start gap-2 text-xs leading-relaxed text-text/55">
                  <span aria-hidden>◆</span> Your dates stay on this page. Nothing is saved or sent.
                </p>
              </form>
            </Panel>

            <div ref={result} className="scroll-mt-24 lg:col-span-7">
              <Panel className="h-full">
                <p className="text-xs font-semibold tracking-[0.16em] text-brand uppercase">
                  {mode === 'example' ? 'Example · 28-day cycle' : mode === 'illustration' ? 'Illustration only · not your predicted dates' : `${c.length}-day cycle · estimated dates`}
                </p>
                <div className="mt-6 grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
                  {/* the wheel */}
                  <div className="relative mx-auto aspect-square w-full max-w-[22rem]">
                    <div className="absolute inset-[16%] grid place-items-center rounded-full bg-[radial-gradient(circle_at_40%_35%,#efe6fc,#e3d5f8_60%,#d9c8f5)] text-center">
                      <div>
                        <p className="text-xs tracking-[0.2em] text-brand/70 uppercase">Day</p>
                        <p className="text-5xl font-semibold text-brand">{day}</p>
                        <p className="mt-1 text-sm font-semibold">{ph.name}</p>
                        <p className="mt-0.5 text-xs text-text/55">{mode === 'illustration' ? 'Illustrative cycle' : fmtLong(dateOf(day))}</p>
                      </div>
                    </div>
                    {Array.from({ length: c.length }, (_, k) => {
                      const d = k + 1
                      const a = (k / c.length) * Math.PI * 2 - Math.PI / 2
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => (setPlaying(false), setDay(d))}
                          aria-pressed={d === day}
                          aria-label={`Cycle day ${d}`}
                          className={`absolute grid size-[8.5%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-[0.6rem] font-semibold transition-transform ${DOT[dayType(c, d)]} ${d === day ? 'scale-[1.45] shadow-[0_0_18px_4px_rgba(123,53,238,0.35)]' : ''}`}
                          style={{ left: `${50 + 43 * Math.cos(a)}%`, top: `${50 + 43 * Math.sin(a)}%` }}
                        >
                          {d}
                        </button>
                      )
                    })}
                  </div>
                  <div>
                    <p className="text-xs font-semibold tracking-[0.16em] text-brand uppercase">{fertile ? 'Estimated fertile window' : ph.tag}</p>
                    <motion.h3 key={ph.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-2xl font-semibold">
                      {ph.title}
                    </motion.h3>
                    <p className="mt-3 leading-relaxed text-text/70">
                      {ph.text}
                      {fertile && ' Pregnancy may be more likely around this time.'}
                    </p>
                    <div className="mt-6 flex items-center gap-3">
                      <button type="button" onClick={() => (setPlaying(false), setDay((d) => Math.max(1, d - 1)))} disabled={day === 1} aria-label="Previous day" className="ghost-btn size-11 justify-center p-0 disabled:opacity-40">‹</button>
                      <button
                        type="button"
                        onClick={() => (day === c.length && setDay(1), setPlaying((p) => !p))}
                        className="ghost-btn"
                      >
                        {playing ? 'Ⅱ Pause' : '▶ Play'}
                      </button>
                      <button type="button" onClick={() => (setPlaying(false), setDay((d) => Math.min(c.length, d + 1)))} disabled={day === c.length} aria-label="Next day" className="ghost-btn size-11 justify-center p-0 disabled:opacity-40">›</button>
                    </div>
                    <input type="range" min={1} max={c.length} value={day} onChange={(e) => (setPlaying(false), setDay(+e.target.value))} aria-label="Cycle day" className="mt-5 w-full accent-[#4120a9]" />
                  </div>
                </div>

                {mode === 'illustration' ? (
                  <p className="mt-8 rounded-2xl bg-brand/6 p-5 text-sm leading-relaxed">
                    {reason} Calendar-based estimates are not shown for your cycle. The wheel is a general 28-day illustration, not a prediction. Speak to a clinician about your individual situation.
                  </p>
                ) : (
                  <>
                    <dl className="mt-8 grid gap-4 border-t border-brand/10 pt-6 sm:grid-cols-3">
                      {[
                        ['Estimated fertile window', `${fmtShort(dateOf(c.start))} – ${fmtShort(dateOf(c.end))}`],
                        ['Estimated ovulation', fmtLong(dateOf(c.ov))],
                        ['Estimated next period', fmtLong(c.next)],
                      ].map(([k, v]) => (
                        <div key={k}>
                          <dt className="text-xs text-text/55">{k}</dt>
                          <dd className="mt-1 font-semibold">{v}</dd>
                        </div>
                      ))}
                    </dl>
                    {passed && (
                      <p className="mt-5 rounded-2xl bg-brand/6 p-5 text-sm leading-relaxed">
                        The estimated next period has already passed. If your period is delayed and pregnancy is possible, consider a pregnancy test and consult your clinician.
                      </p>
                    )}
                  </>
                )}
                <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-text/60">
                  {LEGEND.map(([t, l]) => (
                    <li key={t} className="flex items-center gap-2">
                      <span className={`size-3 rounded-full ${DOT[t]}`} /> {l}
                    </li>
                  ))}
                </ul>
              </Panel>
            </div>
          </div>

          {mode !== 'illustration' && <CalendarGrid c={c} day={day} onDay={(d) => (setPlaying(false), setDay(d))} />}

          <p className="mt-8 max-w-[70ch] text-sm leading-relaxed text-text/60">
            <strong className="text-text">Important:</strong> calendar predictions cannot confirm ovulation or prevent pregnancy. Even regular cycles can vary. The highlighted fertile window is approximate; pregnancy is possible outside it, and a date without highlighting is not a safe day. Do not use this tool as contraception.
          </p>
        </div>
      </section>

      {/* phases */}
      <section className="bg-ink-900 py-20 md:py-28">
        <div className="mx-auto w-full max-w-[1240px] px-6 md:px-12">
          <p className="kicker">The science behind your rhythm</p>
          <h2 className="mt-3 text-[clamp(2rem,4vw,3.2rem)] leading-[1.08] font-semibold">Four phases. One natural rhythm.</h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PHASES.map((p, k) => {
              const on = phaseOf(c, day) === k
              return (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => {
                    setPlaying(false)
                    setDay([1, Math.min(c.ov - 1, c.bleed + 1), c.ov, Math.min(c.length, c.ov + 1)][k])
                    result.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }}
                  className={`group relative overflow-hidden rounded-[1.5rem] bg-[#fff] p-7 text-left ring-1 transition hover:-translate-y-1 ${on ? 'ring-brand' : 'ring-brand/10'}`}
                >
                  <span aria-hidden className="absolute -top-10 -right-10 size-40 rounded-full opacity-80 blur-2xl" style={{ background: WASH[k] }} />
                  <span aria-hidden className="absolute top-6 right-16 size-16 rounded-full opacity-70 blur-xl" style={{ background: WASH[(k + 1) % 4] }} />
                  <span className="index-num relative text-sm">{String(k + 1).padStart(2, '0')}</span>
                  <h3 className="relative mt-10 text-xl font-semibold">{p.name}</h3>
                  <p className="relative mt-3 text-sm leading-relaxed text-text/65">{p.short}</p>
                </button>
              )
            })}
          </div>
          <Panel className="mt-10 md:flex md:items-start md:gap-10">
            <h3 className="shrink-0 text-xl font-semibold md:w-64">Trying for a baby?</h3>
            <p className="mt-3 leading-relaxed text-text/70 md:mt-0">
              Have intercourse every 1–2 days during the estimated fertile window, or every 2–3 days throughout the cycle. Ovulation tests and changes in cervical mucus can offer additional clues. If periods are irregular or pregnancy is taking longer than expected, seek a clinical review.
            </p>
          </Panel>
        </div>
      </section>

      <BirthControl />

      {/* consult */}
      <section className="bg-ink-900 py-20 md:py-28">
        <div className="mx-auto grid w-full max-w-[1240px] gap-10 px-6 md:px-12 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="kicker">Personalised guidance</p>
            <h2 className="mt-3 text-[clamp(2rem,4vw,3.2rem)] leading-[1.08] font-semibold">
              Your body. Your choices. <em className="text-brand not-italic">Our care.</em>
            </h2>
            <p className="mt-5 max-w-[48ch] text-lg leading-relaxed text-text/70">
              Discuss your cycle, fertility goals or contraception options with Dr. Anusuya at Medwell Women’s Speciality Clinic, Thanjavur.
            </p>
            <div className="mt-8">
              <Cta href="/contact/">Book a consultation</Cta>
            </div>
          </div>
          <Checklist title="Prepare for your consultation" items={CONSULT_CHECKLIST} copyTitle="Medwell consultation checklist" />
        </div>
      </section>

      <Sources
        items={[
          'Calendar estimate: cycle length minus 14 gives the estimated ovulation day; the estimated fertile window is that day and the five days before. This simplified model is not a diagnostic or contraceptive tool.',
          'Estimates are not shown for irregular cycles, postpartum or breastfeeding, or hormonal contraception use.',
          'ASRM, Optimizing natural fertility (2022) · CDC, Contraception and birth control methods · WHO, Emergency contraception · NHS, Trying to get pregnant.',
        ]}
      />
    </>
  )
}

function CalendarGrid({ c, day, onDay }: { c: ReturnType<typeof cycleOf>; day: number; onDay: (d: number) => void }) {
  const lead = (new Date(c.lmp).getUTCDay() + 6) % 7
  const month = (d: number) => new Date(d).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const m1 = month(c.lmp)
  const m2 = month(c.next)
  return (
    <Panel className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-xl font-semibold">Cycle dates</h3>
        <p className="text-sm text-text/55">{m1 === m2 ? m1 : `${m1} – ${m2}`}</p>
      </div>
      <div className="mx-auto mt-6 grid max-w-[44rem] grid-cols-7 gap-1.5 text-center sm:gap-2.5">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((w) => (
          <div key={w} className="pb-2 text-[0.7rem] tracking-wider text-text/45 uppercase">
            {w}
          </div>
        ))}
        {Array.from({ length: lead }, (_, k) => (
          <div key={'l' + k} />
        ))}
        {Array.from({ length: c.length }, (_, k) => {
          const d = k + 1
          const date = c.lmp + k * DAY
          return (
            <button
              key={d}
              type="button"
              onClick={() => onDay(d)}
              aria-pressed={d === day}
              className={`grid aspect-square place-items-center rounded-xl text-sm font-semibold transition sm:rounded-2xl ${DOT[dayType(c, d)]} ${d === day ? 'outline-2 outline-offset-2 outline-brand' : ''}`}
            >
              <span>
                {new Date(date).getUTCDate()}
                <small className="block text-[0.6rem] font-normal opacity-70">{fmtShort(date).split(' ')[1]}</small>
              </span>
            </button>
          )
        })}
        <div className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-[#e9b9c6] text-sm font-semibold sm:rounded-2xl">
          <span>
            {new Date(c.next).getUTCDate()}
            <small className="block text-[0.6rem] font-normal opacity-70">Next*</small>
          </span>
        </div>
      </div>
    </Panel>
  )
}

function BirthControl() {
  const [group, setGroup] = useState<(typeof METHOD_GROUPS)[number]>('All options')
  const list = useMemo(() => METHODS.map((m, i) => ({ m, i })).filter(({ m }) => group === 'All options' || m.group === group), [group])
  const [sel, setSel] = useState(0)
  const active = list.some(({ i }) => i === sel) ? sel : list[0].i
  const m = METHODS[active]
  return (
    <section id="birth-control" className="bg-ink-950 py-20 md:py-28">
      <div className="mx-auto w-full max-w-[1240px] px-6 md:px-12">
        <p className="kicker">Informed choices</p>
        <h2 className="mt-3 text-[clamp(2rem,4vw,3.2rem)] leading-[1.08] font-semibold">Birth control, explained.</h2>
        <p className="mt-4 max-w-[56ch] text-lg leading-relaxed text-text/70">
          Learn how different methods work. The best choice depends on your health, preferences and plans for pregnancy. An ovulation calendar alone is not reliable birth control.
        </p>
        <div className="mt-10 flex gap-2 overflow-x-auto pb-2" role="tablist">
          {METHOD_GROUPS.map((g) => (
            <button key={g} type="button" role="tab" aria-selected={g === group} onClick={() => setGroup(g)} className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition ${g === group ? 'bg-brand text-[#fff]' : 'bg-[#fff] text-text/70 ring-1 ring-brand/12 hover:ring-brand/30'}`}>
              {g}
            </button>
          ))}
        </div>
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <ul className="grid content-start gap-3 lg:col-span-5">
            {list.map(({ m: x, i }) => (
              <li key={x.name}>
                <button type="button" onClick={() => setSel(i)} aria-pressed={i === active} className={`flex w-full items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left ring-1 transition ${i === active ? 'bg-brand/6 ring-brand' : 'bg-[#fff] ring-brand/10 hover:ring-brand/30'}`}>
                  <span>
                    <strong className="block font-semibold">{x.name}</strong>
                    <small className="text-text/55">{x.group}</small>
                  </span>
                  <span className="text-sm font-semibold text-brand">{x.rateText}</span>
                </button>
              </li>
            ))}
          </ul>
          <Panel className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-[0.16em] text-brand uppercase">{m.group}</p>
            <h3 className="mt-2 text-2xl font-semibold">{m.name}</h3>
            <p className="mt-4 leading-relaxed text-text/70">{m.description}</p>
            <div className="mt-8">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-text/60">Typical-use pregnancy rate in the first year</span>
                <span className="text-2xl font-semibold text-brand">{m.rateText}</span>
              </div>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-brand/10">
                <motion.div className="h-full rounded-full bg-brand" initial={false} animate={{ width: `${Math.max(1.5, m.rate * 4)}%` }} transition={{ duration: 0.6 }} />
              </div>
              <p className="mt-2 text-xs text-text/55">{m.interpret}</p>
            </div>
            <dl className="mt-8 grid gap-6 border-t border-brand/10 pt-6 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-semibold">How often?</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-text/70">{m.frequency}</dd>
              </div>
              <div>
                <dt className="text-sm font-semibold">Considerations</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-text/70">{m.consider}</dd>
              </div>
            </dl>
            <p className="mt-6 rounded-xl bg-ink-950 px-4 py-3 text-sm text-text/70">
              {'sti' in m ? 'Latex condoms help reduce STI risk; not complete protection.' : 'Does not protect against STIs. Condoms can be used for added STI protection.'}
            </p>
          </Panel>
        </div>
        <p className="mt-6 text-xs leading-relaxed text-text/50">
          Typical-use estimates are population-level figures (CDC) and are not individual guarantees. Availability, approved duration and suitability may differ in India. Discuss options with a qualified clinician.
        </p>
        <div className="mt-10 rounded-[1.75rem] border border-[#e9b9c6] bg-[#fdf3f5] p-7 md:p-9">
          <h3 className="text-lg font-semibold">Need emergency contraception?</h3>
          <p className="mt-2 max-w-[75ch] leading-relaxed text-text/75">
            If contraception failed or you had unprotected sex, contact a healthcare professional or pharmacist as soon as possible. Emergency pills and a copper IUD may be options within 5 days, depending on the method and your situation. Earlier is better. Emergency contraception does not end an established pregnancy or protect against STIs.
          </p>
        </div>
      </div>
    </section>
  )
}

export function Checklist({ title, items, copyTitle }: { title: string; items: string[]; copyTitle: string }) {
  const [status, setStatus] = useState('')
  return (
    <Panel>
      <h3 className="text-xl font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-text/60">Consider bringing these details:</p>
      <ul className="mt-6 grid gap-4">
        {items.map((t) => (
          <li key={t} className="flex gap-3 leading-relaxed">
            <span aria-hidden className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-brand/10 text-[0.65rem] text-brand">✓</span>
            {t}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(copyTitle + '\n' + items.map((t) => '• ' + t).join('\n'))
            setStatus('Copied.')
          } catch {
            setStatus('Copy is unavailable in this browser.')
          }
        }}
        className="ghost-btn mt-8"
      >
        Copy checklist
      </button>
      <p aria-live="polite" className="mt-2 text-xs text-text/55">
        {status}
      </p>
    </Panel>
  )
}

export function Sources({ items }: { items: string[] }) {
  return (
    <section className="bg-ink-950 py-16">
      <div className="mx-auto w-full max-w-[1240px] px-6 md:px-12">
        <details className="rounded-2xl bg-[#fff] p-6 ring-1 ring-brand/10 md:p-8">
          <summary className="cursor-pointer font-semibold">Clinical sources and limitations</summary>
          <ul className="mt-5 grid gap-3 text-sm leading-relaxed text-text/65">
            {items.map((t) => (
              <li key={t}>{t}</li>
            ))}
            <li>This tool is educational. It does not store your inputs or provide a diagnosis or prescription.</li>
          </ul>
        </details>
      </div>
    </section>
  )
}

export { Panel }
