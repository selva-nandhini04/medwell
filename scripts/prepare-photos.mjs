// Grades site photography into the brand palette and strips all metadata.
//   <name>.webp      realistic black and white (the brand purple comes from the page around it)
//   <name>-duo.webp  brand duotone (ink → purple → lavender), used for reveals and transitions
// Sources: assets-src/photos (see CREDITS in src/data/credits.ts).
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'

const SRC = 'assets-src/photos/'
const OUT = 'public/img/photos/'
mkdirSync(OUT, { recursive: true })

/** name → [source file, crop gravity] */
const PHOTOS = {
  'bump-window': ['bump-window.jpg', 'centre'],
  'bump-light': ['bump-light.jpg', 'centre'],
  'hands-navy': ['hands-navy-1.jpg', 'centre'],
  'hands-navy-2': ['hands-navy-2.jpg', 'centre'],
  crimson: ['crimson.jpg', 'centre'],
  // Unsplash (Unsplash License)
  'baby-feet': ['u-baby-feet.jpg', 'centre'],
  'baby-finger': ['u-baby-finger.jpg', 'centre'],
  'couple-scan': ['u-couple-scan.jpg', 'centre'],
  'elder-sari': ['u-elder-sari-crop.jpg', 'north'],
  'mother-daughter': ['u-mother-daughter.jpg', 'centre'],
  'newborn-window': ['u-newborn-window.jpg', 'centre'],
  'pregnant-wicker': ['u-pregnant-wicker.jpg', 'centre'],
  'scan-hold': ['u-scan-hold.jpg', 'centre'],
  'stethoscope': ['u-stethoscope.jpg', 'centre'],
  'waiting-room': ['u-waiting-room.jpg', 'centre'],
  'young-sari': ['u-young-sari.jpg', 'north'],
  // the original mother-in-the-grass photo, kept for the pregnancy-weeks ring
  'mother-grass-original': ['mother-grass.jpg', 'north'],
  // Indian faces (Unsplash, Unsplash License)
  'consult-doctor': ['in-consult-doctor.jpg', 'centre'],
  'consult': ['in-consult.jpg', 'centre'],
  'doctor-talk': ['in-doctor-talk.jpg', 'centre'],
  'couple': ['in-couple.jpg', 'centre'],
  'meditate': ['in-meditate.jpg', 'centre'],
  'mother-grass': ['in-mother-grass.jpg', 'centre'],
  'mother-kiss': ['in-mother-kiss.jpg', 'centre'],
  'mother-lift': ['in-mother-lift.jpg', 'centre'],
  'mother-laugh-baby': ['in-mother-laugh-baby.jpg', 'centre'],
  'phone-call': ['in-phone-call.jpg', 'centre'],
  'thoughtful': ['in-thoughtful.jpg', 'centre'],
  'wisdom': ['in-wisdom.jpg', 'centre'],
  'women-bench': ['in-women-bench.jpg', 'centre'],
  'writing': ['in-writing.jpg', 'centre'],
  'yoga': ['in-yoga.jpg', 'centre'],
  'young-woman': ['in-young-woman.jpg', 'centre'],
  'mother-red-sari': ['in-mother-red-sari.jpg', 'centre'],
}

const lerp = (a, b, t) => a + (b - a) * t
// ink #10091B → brand #7137A5 → lavender #E6D4FB
const STOPS = [
  [0, [16, 9, 27]],
  [0.55, [113, 55, 165]],
  [1, [236, 222, 252]],
]
function duo(l) {
  for (let i = 1; i < STOPS.length; i++) {
    if (l <= STOPS[i][0]) {
      const [a, ca] = STOPS[i - 1]
      const [b, cb] = STOPS[i]
      const t = (l - a) / (b - a)
      return ca.map((c, k) => Math.round(lerp(c, cb[k], t)))
    }
  }
  return STOPS[STOPS.length - 1][1]
}

for (const [name, [file, gravity]] of Object.entries(PHOTOS)) {
  // HD: 2400 px for large screens and sharp displays, 1200 px for phones (never enlarged)
  for (const width of [2400, 1200]) {
    const suffix = width === 1200 ? '-sm' : ''
    const base = sharp(SRC + file).rotate().resize({ width, withoutEnlargement: true, position: gravity })

    const meta = await base.clone().toBuffer({ resolveWithObject: true })
    await sharp(meta.data)
      .greyscale()
      .linear(1.06, -6)
      .webp({ quality: 84, smartSubsample: true, effort: 5 })
      .toFile(`${OUT}${name}${suffix}.webp`)

    const { data, info } = await base.clone().greyscale().normalise().raw().toBuffer({ resolveWithObject: true })
    const rgb = Buffer.alloc(info.width * info.height * 3)
    for (let i = 0; i < info.width * info.height; i++) rgb.set(duo(data[i] / 255), i * 3)
    await sharp(rgb, { raw: { width: info.width, height: info.height, channels: 3 } })
      .webp({ quality: 80 })
      .toFile(`${OUT}${name}-duo${suffix}.webp`)
  }
  console.log('graded', name)
}
