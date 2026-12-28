// Grades site photography into the brand palette and strips all metadata.
//   <name>.webp      natural, gently graded (cooler, slightly desaturated, lifted blacks to plum)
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
  'mother-grass': ['mother-grass.jpg', 'north'],
  crimson: ['crimson.jpg', 'centre'],
  'young-woman': ['service-metwell-1-B8go8NHf.jpg', 'north'],
  couple: ['service-metwell-3-Cga5tqKg.jpg', 'north'],
  wisdom: ['service-metwell-4-CAhGVRMp.jpg', 'north'],
  meditate: ['service-metwell-5-VvZF_HWC.jpg', 'centre'],
  consult: ['Medwell-Story-img-1-q9SZzilf.jpg', 'centre'],
  // Unsplash (Unsplash License)
  'baby-feet': ['u-baby-feet.jpg', 'centre'],
  'baby-finger': ['u-baby-finger.jpg', 'centre'],
  'consult-doctor': ['u-consult-doctor.jpg', 'north'],
  'couple-scan': ['u-couple-scan.jpg', 'centre'],
  'doctor-talk': ['u-doctor-talk.jpg', 'centre'],
  'elder-sari': ['u-elder-sari-crop.jpg', 'north'],
  'mother-daughter': ['u-mother-daughter.jpg', 'centre'],
  'mother-kiss': ['u-mother-kiss.jpg', 'centre'],
  'mother-laugh-baby': ['u-mother-laugh-baby.jpg', 'centre'],
  'mother-lift': ['u-mother-lift.jpg', 'centre'],
  'mother-red-sari': ['u-mother-red-sari.jpg', 'north'],
  'newborn-window': ['u-newborn-window.jpg', 'centre'],
  'phone-call': ['u-phone-call.jpg', 'centre'],
  'pregnant-wicker': ['u-pregnant-wicker.jpg', 'centre'],
  'scan-hold': ['u-scan-hold.jpg', 'centre'],
  'stethoscope': ['u-stethoscope.jpg', 'centre'],
  'thoughtful': ['u-thoughtful.jpg', 'centre'],
  'waiting-room': ['u-waiting-room.jpg', 'centre'],
  'women-bench': ['u-women-bench.jpg', 'centre'],
  'writing': ['u-writing.jpg', 'centre'],
  'yoga': ['u-yoga.jpg', 'centre'],
  'young-sari': ['u-young-sari.jpg', 'north'],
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
    const wash = await sharp({
      create: { width: meta.info.width, height: meta.info.height, channels: 4, background: { r: 113, g: 55, b: 165, alpha: 0.12 } },
    })
      .png()
      .toBuffer()
    await sharp(meta.data)
      .modulate({ saturation: 0.96, brightness: 1 })
      .composite([{ input: wash, blend: 'soft-light' }])
      .linear(0.98, 2)
      .webp({ quality: 82, smartSubsample: true, effort: 5 })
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
