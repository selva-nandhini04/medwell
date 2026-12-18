/**
 * Week-by-week pregnancy guide for the trimester ring.
 * Sizes and weights are commonly published approximate averages (crown-to-rump length until
 * 20 weeks, crown-to-heel after). They are guidance only; every pregnancy is different.
 * The check-up schedule reflects a typical antenatal plan in India; the doctor tailors it.
 */

export const FIRST_WEEK = 4
export const LAST_WEEK = 40

export type Checkpoint = {
  week: number
  lengthCm: number
  weightG: number
  compare: string
  milestone: string
}

export const CHECKPOINTS: Checkpoint[] = [
  { week: 4, lengthCm: 0.1, weightG: 0, compare: 'a poppy seed', milestone: 'Implantation is complete and the placenta begins to form.' },
  { week: 6, lengthCm: 0.6, weightG: 0, compare: 'a lentil', milestone: 'A tiny heartbeat may be seen on an early scan.' },
  { week: 8, lengthCm: 1.6, weightG: 1, compare: 'a raspberry', milestone: 'Fingers and toes are beginning to form.' },
  { week: 10, lengthCm: 3.1, weightG: 4, compare: 'a strawberry', milestone: 'All the major organs have begun to form.' },
  { week: 12, lengthCm: 5.4, weightG: 14, compare: 'a lime', milestone: 'Reflexes begin: baby can curl tiny fingers.' },
  { week: 14, lengthCm: 8.7, weightG: 43, compare: 'a lemon', milestone: 'Baby can squint, frown and make little faces.' },
  { week: 16, lengthCm: 11.6, weightG: 100, compare: 'an avocado', milestone: 'Some mothers feel the first flutters between 16 and 20 weeks.' },
  { week: 18, lengthCm: 14.2, weightG: 190, compare: 'a bell pepper', milestone: 'Baby is beginning to hear sounds, including your voice.' },
  { week: 20, lengthCm: 25.6, weightG: 300, compare: 'a banana', milestone: 'Halfway there. Baby swallows and practises movements.' },
  { week: 22, lengthCm: 27.8, weightG: 430, compare: 'a large mango', milestone: 'Eyebrows and eyelashes are forming.' },
  { week: 24, lengthCm: 30, weightG: 600, compare: 'an ear of corn', milestone: 'The lungs begin making surfactant, which helps them work after birth.' },
  { week: 26, lengthCm: 35.6, weightG: 760, compare: 'a cauliflower', milestone: 'Baby responds to touch and to sound.' },
  { week: 28, lengthCm: 37.6, weightG: 1000, compare: 'a brinjal', milestone: 'Eyes can open and close. The third trimester begins.' },
  { week: 30, lengthCm: 39.9, weightG: 1300, compare: 'a cabbage', milestone: 'Baby is gaining weight quickly now.' },
  { week: 32, lengthCm: 42.4, weightG: 1700, compare: 'a coconut', milestone: 'Baby practises breathing and may settle head-down.' },
  { week: 34, lengthCm: 45, weightG: 2100, compare: 'a pineapple', milestone: 'The lungs and nervous system keep maturing.' },
  { week: 36, lengthCm: 47.4, weightG: 2600, compare: 'a papaya', milestone: 'Baby is laying down fat to stay warm after birth.' },
  { week: 38, lengthCm: 49.8, weightG: 3100, compare: 'a small pumpkin', milestone: 'From 37 weeks, baby is considered term.' },
  { week: 40, lengthCm: 51.2, weightG: 3400, compare: 'a small watermelon', milestone: 'Your due date. Only a few babies arrive exactly on it.' },
]

export const TRIMESTERS = [
  {
    name: '1st trimester',
    weeks: 'Weeks 1–13',
    from: 1,
    to: 13,
    tip: 'Nausea and tiredness are common. Small, frequent meals, rest and folic acid help.',
  },
  {
    name: '2nd trimester',
    weeks: 'Weeks 14–27',
    from: 14,
    to: 27,
    tip: 'Energy often returns. Gentle exercise, iron-rich food and good posture support you.',
  },
  {
    name: '3rd trimester',
    weeks: 'Weeks 28–40',
    from: 28,
    to: 40,
    tip: 'Notice baby’s movements every day and rest on your side. Call us about reduced movements, bleeding or leaking fluid.',
  },
]

/** Typical antenatal care, by the weeks it falls in. */
export const CARE: { from: number; to: number; items: string[] }[] = [
  { from: 4, to: 10, items: ['Pregnancy confirmation & dating scan', 'First antenatal visit & folic acid', 'Blood tests: group, haemoglobin, thyroid'] },
  { from: 11, to: 14, items: ['NT scan & first-trimester screening', 'Antenatal check-up'] },
  { from: 15, to: 17, items: ['Monthly antenatal check-up', 'Iron & calcium as advised'] },
  { from: 18, to: 22, items: ['Anomaly (TIFFA) scan, 18–22 weeks', 'Antenatal check-up'] },
  { from: 23, to: 28, items: ['Glucose tolerance test, 24–28 weeks', 'Vaccination as advised'] },
  { from: 29, to: 34, items: ['Growth scan & monitoring', 'Check-ups every two weeks'] },
  { from: 35, to: 40, items: ['Weekly check-ups', 'Birth preparation & guidance', 'Birth plan & hospital bag'] },
]

export const trimesterOf = (week: number) => TRIMESTERS.findIndex((t) => week >= t.from && week <= t.to)
export const careFor = (week: number) => CARE.find((c) => week >= c.from && week <= c.to) ?? CARE[CARE.length - 1]

/** The checkpoint at or before this week. */
export const checkpointFor = (week: number) => [...CHECKPOINTS].reverse().find((c) => c.week <= week) ?? CHECKPOINTS[0]

/** Length and weight eased between checkpoints, so the numbers flow as the ring turns. */
export function measuresAt(week: number) {
  const w = Math.min(LAST_WEEK, Math.max(FIRST_WEEK, week))
  let i = CHECKPOINTS.findIndex((c) => c.week > w)
  if (i === -1) i = CHECKPOINTS.length - 1
  const b = CHECKPOINTS[i]
  const a = CHECKPOINTS[Math.max(0, i - 1)]
  const t = b.week === a.week ? 1 : (w - a.week) / (b.week - a.week)
  // published lengths switch from crown-to-rump to crown-to-heel at 20 weeks: before then,
  // carry on the crown-to-rump curve instead of blending the two measures
  const prev = CHECKPOINTS[Math.max(0, i - 2)]
  const length =
    b.week === 20 && w < 20
      ? a.lengthCm + ((a.lengthCm - prev.lengthCm) / (a.week - prev.week)) * (w - a.week)
      : a.lengthCm + (b.lengthCm - a.lengthCm) * t
  return {
    lengthCm: length,
    weightG: a.weightG + (b.weightG - a.weightG) * t,
  }
}
