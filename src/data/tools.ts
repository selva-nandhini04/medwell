/** Content and arithmetic for the two Medwell tools. Wording and figures come from the clinic's own
 *  prototypes ("The Rhythm Within" and "The Miracle Within"), which cite ASRM, CDC, WHO, NHS and
 *  ACOG/SMFM. Both prototypes ask for clinical review before public use: keep that review pending. */

export const DAY = 86400000

/** today at UTC midnight, in India */
export function todayUTC() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const get = (k: string) => +p.find((x) => x.type === k)!.value
  return Date.UTC(get('year'), get('month') - 1, get('day'))
}
export const iso = (d: number) => new Date(d).toISOString().slice(0, 10)
export function parseISO(s: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const d = Date.parse(s + 'T00:00:00Z')
  return Number.isFinite(d) && iso(d) === s ? d : null
}
export const fmtLong = (d: number) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
export const fmtShort = (d: number) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/* ---------- cycle & ovulation ---------- */

export type Cycle = { lmp: number; length: number; bleed: number; ov: number; start: number; end: number; next: number }
/** calendar estimate: ovulation on day (length − 14); the fertile window is that day and the five before */
export function cycleOf(lmp: number, length: number, bleed: number): Cycle {
  const ov = length - 14
  return { lmp, length, bleed, ov, start: Math.max(1, ov - 5), end: ov, next: lmp + length * DAY }
}
export type DayType = 'period' | 'fertile' | 'ovu' | 'other'
export function dayType(c: Cycle, d: number): DayType {
  if (d === c.ov) return 'ovu'
  if (d >= c.start && d <= c.end) return 'fertile'
  if (d <= c.bleed) return 'period'
  return 'other'
}
export function phaseOf(c: Cycle, d: number) {
  if (d === c.ov) return 2
  if (d <= c.bleed && d < c.ov) return 0
  if (d < c.ov) return 1
  return 3
}

export const PHASES = [
  {
    name: 'Menstruation',
    tag: 'The cycle begins',
    title: 'A time of renewal',
    text: 'The uterine lining sheds as menstrual bleeding. This is the beginning of a new cycle. The follicular phase has already begun.',
    short: 'The uterine lining sheds. The first day of bleeding marks day one.',
  },
  {
    name: 'Follicular phase',
    tag: 'Preparing for ovulation',
    title: 'A time of growth',
    text: 'Follicles grow in the ovaries and estrogen helps rebuild the uterine lining. The timing of ovulation can vary from cycle to cycle.',
    short: 'A follicle develops and estrogen supports renewal of the uterine lining.',
  },
  {
    name: 'Ovulation',
    tag: 'Egg release',
    title: 'A moment of possibility',
    text: 'An ovary releases an egg around this time. The fertile window includes the days leading up to ovulation because sperm can survive for several days. This date is only an estimate.',
    short: 'An egg is released from the ovary. The fertile window includes the days before release.',
  },
  {
    name: 'Luteal phase',
    tag: 'After ovulation',
    title: 'A time of preparation',
    text: 'After ovulation, progesterone supports the uterine lining. If pregnancy does not occur, hormone levels fall and another period begins.',
    short: 'Progesterone supports the uterine lining until the next cycle or pregnancy.',
  },
] as const

export const METHODS = [
  { name: 'Copper IUD', group: 'Long-acting', rate: 0.8, rateText: '0.8%', interpret: 'Approximately 0.8 pregnancies per 100 users.', frequency: 'Works for years, depending on the device. Fitted and removed by a clinician.', description: 'A small non-hormonal device placed in the uterus. Copper interferes with sperm function and helps prevent fertilisation.', consider: 'May cause heavier periods or cramps, particularly at first. Can be used as emergency contraception in appropriate situations.' },
  { name: 'Hormonal IUD', group: 'Long-acting', rate: 0.4, rateText: '0.1–0.4%', interpret: 'Approximately 0.1 to 0.4 pregnancies per 100 users.', frequency: 'Works for several years depending on the device.', description: 'A small device releases progestin mainly in the uterus. It thickens cervical mucus, making it harder for sperm to reach an egg.', consider: 'Bleeding may become lighter or irregular. Insertion and removal require a trained clinician.' },
  { name: 'Implant', group: 'Long-acting', rate: 0.1, rateText: '0.1%', interpret: 'Approximately 0.1 pregnancies per 100 users.', frequency: 'A small rod under the skin of the upper arm; lasts years, depending on the product.', description: 'Progestin released by the implant usually prevents egg release and thickens cervical mucus.', consider: 'Irregular bleeding can occur. A trained clinician must insert and remove it.' },
  { name: 'Contraceptive injection', group: 'Regular use', rate: 4, rateText: '4%', interpret: 'Approximately 4 pregnancies per 100 users.', frequency: 'Typically repeated every three months for the DMPA injection.', description: 'A progestin injection suppresses ovulation and thickens cervical mucus.', consider: 'Periods may change. Return to fertility may take longer after stopping. Discuss bone health and suitability.' },
  { name: 'Contraceptive pill', group: 'Regular use', rate: 7, rateText: '7%', interpret: 'Approximately 7 pregnancies per 100 users.', frequency: 'Take daily; correct timing and missed-pill advice depend on the formulation.', description: 'Combined and progestin-only pills use hormones to prevent pregnancy, mainly by suppressing ovulation and/or thickening cervical mucus.', consider: 'A clinician should assess suitability, especially for estrogen-containing pills if you have clotting risks, migraine with aura or other health conditions.' },
  { name: 'External condom', group: 'Every time', rate: 13, rateText: '13%', interpret: 'Approximately 13 pregnancies per 100 users.', frequency: 'Use a new condom correctly from the start to the end of each act of sex.', description: 'A barrier prevents semen from entering the vagina. Latex condoms also help reduce the risk of HIV and other STIs.', consider: 'Correct and consistent use is important; breakage or slippage may require emergency contraception advice.', sti: true },
  { name: 'Fertility awareness', group: 'Cycle-based', rate: 23, rateText: '2–23%', interpret: 'Approximately 2 to 23 pregnancies per 100 users, depending on the method.', frequency: 'Requires consistent tracking and trained guidance; methods vary.', description: 'Structured fertility awareness methods track cycle signs to identify potentially fertile days and use abstinence or barriers during those times.', consider: 'The simple calendar above is not a validated fertility-awareness contraceptive method. Irregular cycles can make prediction harder.' },
  { name: 'Permanent contraception', group: 'Permanent', rate: 0.5, rateText: '0.15–0.5%', interpret: 'Approximately 0.15 pregnancies per 100 vasectomy users and 0.5 per 100 tubal surgery users in the first year (after effectiveness is confirmed for vasectomy).', frequency: 'A permanent procedure; vasectomy requires confirmation of effectiveness.', description: 'Tubal surgery blocks the fallopian tubes; vasectomy blocks sperm entering semen. Both are intended to be permanent.', consider: 'Requires careful informed counselling. Use another method after vasectomy until a clinician confirms effectiveness.' },
] as const
export const METHOD_GROUPS = ['All options', 'Long-acting', 'Regular use', 'Every time', 'Cycle-based', 'Permanent'] as const

export const CONSULT_CHECKLIST = [
  'Dates of recent periods and cycle variability',
  'Pregnancy plans and contraceptive preferences',
  'Medical conditions, medicines and breastfeeding status',
  'Any concerns about bleeding, pain or side effects',
]

/* ---------- pregnancy ---------- */

export type DatingMode = 'lmp' | 'edd' | 'scan' | 'ivf'
export type Pregnancy = { start: number; edd: number; elapsed: number; method: string; note: string }
export function pregnancyOf(
  m: DatingMode,
  d: number,
  o: { cycle?: number; weeks?: number; days?: number; age?: number },
  now: number,
): Pregnancy {
  let start: number
  let method: string
  let note: string
  if (m === 'lmp') {
    const c = o.cycle ?? 28
    if (!Number.isInteger(c) || c < 20 || c > 44) throw Error('Enter a cycle length between 20 and 44 days.')
    start = d + (c - 28) * DAY
    method = 'Last period'
    note = c === 28 ? 'Assumes a regular 28-day cycle.' : 'Cycle-adjusted estimate; confirm with your clinician.'
  } else if (m === 'edd') {
    start = d - 280 * DAY
    method = 'Known due date'
    note = 'Based on your entered due date.'
  } else if (m === 'scan') {
    const w = o.weeks ?? NaN
    const dd = o.days ?? 0
    if (!Number.isInteger(w) || w < 0 || w > 42 || !Number.isInteger(dd) || dd < 0 || dd > 6) throw Error('Check the weeks and days from your scan.')
    start = d - (w * 7 + dd) * DAY
    method = 'Ultrasound'
    note = 'Uses the gestational age recorded at your scan.'
  } else {
    const a = o.age ?? 5
    if (![3, 5, 6].includes(a)) throw Error('Select a valid embryo age.')
    start = d - (14 + a) * DAY
    method = 'IVF transfer'
    note = 'Calculated using embryo age on the transfer date.'
  }
  if (m !== 'edd' && d > now) throw Error('That date cannot be in the future.')
  const elapsed = Math.round((now - start) / DAY)
  if (elapsed < 0) throw Error('The entered information produces a pregnancy date in the future. Please check your dates.')
  if (elapsed > 315) throw Error('This date is outside the pregnancy calculator range. Please check your dates with your clinician.')
  return { start, edd: start + 280 * DAY, elapsed, method, note }
}
export const trimesterOf = (days: number) => (days < 98 ? 'First trimester' : days < 196 ? 'Second trimester' : 'Third trimester')

export const MILESTONES: [number, string, string][] = [
  [0, 'A new beginning', 'Gestational age starts on the first day of the last menstrual period in conventional dating, before conception usually occurs.'],
  [4, 'Tiny beginnings', 'Early pregnancy changes are underway. A pregnancy test may detect pregnancy around this time.'],
  [8, 'Forming foundations', 'Important organs and body structures are developing rapidly.'],
  [12, 'A growing little life', 'The first trimester is nearing its end. Your clinician can discuss dating and screening options.'],
  [14, 'A new chapter', 'The second trimester has begun. Antenatal visits continue to support your health and your baby’s growth.'],
  [20, 'Little movements', 'Many people start to notice fetal movement around this stage. Your care team can discuss your anatomy scan.'],
  [28, 'Growing stronger', 'The third trimester begins. Baby continues to grow and mature.'],
  [36, 'Almost time to meet', 'Your care team can help you prepare for birth and discuss your individual birth plan.'],
  [40, 'Hello, little one', 'The estimated due date is a guide, not a promise. Your care team will help you plan the next steps.'],
]
