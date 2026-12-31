import type { Stage } from './stages'

/** The hero's six milestones, as stages the thread lays on its line: for each, the cord rises a
 *  little from the line and the thread goes once round, a loop, in which the milestone's icon then
 *  appears. Same units as stages.ts: thousandths of the shape's height, y down, cord foot at (0, 0). */
export const MILESTONE_INFO = [
  {
    id: 'beginning',
    label: 'Beginning',
    when: 'Early pregnancy',
    title: 'A little miracle begins',
    body: 'Every journey starts differently. Early pregnancy care gives you space for questions, reassurance and a plan made for you.',
    tags: 'Pregnancy confirmation · personalised antenatal guidance',
    img: '/img/stages-v2/hero-beginning.webp',
    alt: 'A first cell, the very beginning of a pregnancy',
  },
  {
    id: 'heartbeat',
    label: 'Heartbeat',
    when: 'First trimester',
    title: 'A tiny heart, a beautiful hope',
    body: 'The first months can be full of wonder and uncertainty. We help you understand your pregnancy and feel supported.',
    tags: 'Early pregnancy assessment · ultrasound',
    img: '/img/stages-v2/hero-heartbeat.webp',
    alt: 'An embryo at about six weeks',
  },
  {
    id: 'growth',
    label: 'Growth',
    when: 'Second trimester',
    title: 'Growing together',
    body: 'As pregnancy progresses, thoughtful follow-up and conversations about your wellbeing help you prepare for the months ahead.',
    tags: 'Antenatal check-ups · ultrasound · nutrition guidance',
    img: '/img/stages-v2/hero-growth.webp',
    alt: 'A baby at about twenty weeks',
  },
  {
    id: 'movement',
    label: 'Movement',
    when: 'Third trimester',
    title: 'Little kicks. Big dreams.',
    body: 'The approach of birth brings a new chapter of anticipation. Our team helps you prepare for it, your way.',
    tags: 'Maternal wellbeing · birth preparation',
    img: '/img/stages-v2/hero-movement.webp',
    alt: 'An expectant mother in a silk sari and flower garlands',
  },
  {
    id: 'birth',
    label: 'Birth',
    when: 'Around birth',
    title: 'The moment everything changes',
    body: 'A new beginning for your family. Unhurried counselling helps you talk through birth preferences and delivery planning.',
    tags: 'Delivery planning · labour counselling',
    img: '/img/stages-v2/hero-birth.webp',
    alt: 'A mother nose to nose with her newborn',
  },
  {
    id: 'motherhood',
    label: 'Motherhood',
    when: 'After birth',
    title: 'A new chapter of love',
    body: 'Care continues beyond pregnancy. Your own recovery, confidence and emotional wellbeing deserve attention too.',
    tags: 'Postnatal recovery · feeding support',
    img: '/img/stages-v2/hero-motherhood.webp',
    alt: 'A mother holding her smiling baby',
  },
] as const

const CORD = 160 // the cord's rise before the loop, in the shape's thousandths
const R = (1000 - CORD) / 2

function loopStage(i: number): Stage {
  const m = MILESTONE_INFO[i]
  const cord: number[] = []
  for (let k = 0; k <= 11; k++) cord.push(0, -Math.round((CORD * k) / 11))
  // once round, clockwise on screen from the loop's lowest point (where the cord meets it)
  const outline: number[] = []
  const n = 96
  for (let k = 0; k < n; k++) {
    const t = (k / n) * Math.PI * 2
    outline.push(Math.round(-R * Math.sin(t)), Math.round(-CORD - R + R * Math.cos(t)))
  }
  return { when: m.label, label: m.when, src: m.img, scale: 0.3, twists: 1, cord, outline, img: [-R, -CORD - 2 * R, 2 * R, 2 * R] }
}

export const MILESTONES: Stage[] = MILESTONE_INFO.map((_, i) => loopStage(i))
