// Link-preview cards (1200×630) for each page: text on the left, a page photo fading in from the right.
import sharp from 'sharp'
const W = 1200, H = 630
const CARDS = [
  ['home', 'mother-grass', 'Every beautiful beginning', 'deserves extraordinary care.'],
  ['about', 'bump-light', 'Where care', 'becomes new life.'],
  ['services', 'consult-doctor', 'Care for every stage', 'of womanhood.'],
  ['stories', 'crimson', 'Patient stories', 'of hope and healing.'],
  ['contact', 'bump-window', 'Visit us in Thanjavur', 'or book online.'],
  ['tools', 'mother-daughter', 'Tools that help,', 'private and free.'],
  ['tools-cycle', 'young-sari', 'Ovulation calculator:', 'know your cycle.'],
  ['tools-pregnancy', 'mother-grass', 'Due date calculator:', 'find your EDD.'],
]
const logo = await sharp('public/img/medwell-logo.png').resize({ width: 300 }).toBuffer()
for (const [name, photo, l1, l2] of CARDS) {
  const img = await sharp(`public/img/photos/${photo}.webp`).resize(640, H, { fit: 'cover', position: 'attention' }).toBuffer()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><linearGradient id="f" x1="0" x2="1"><stop offset="0.47" stop-color="#fbfaf8"/><stop offset="0.66" stop-color="#fbfaf8" stop-opacity="0"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#f)"/>
  <g font-family="Poppins, Segoe UI, Arial, sans-serif">
    <text x="72" y="318" font-size="52" font-weight="700" fill="#1a1230">${l1}</text>
    <text x="72" y="384" font-size="52" font-weight="500" font-style="italic" fill="#4120a9">${l2}</text>
    <text x="72" y="548" font-size="24" fill="#5b5470">Women's Speciality Clinic · Thanjavur</text>
  </g>
  <rect x="72" y="420" width="80" height="5" rx="2.5" fill="#4120a9"/>
</svg>`
  await sharp({ create: { width: W, height: H, channels: 3, background: '#fbfaf8' } })
    .composite([{ input: img, left: W - 640, top: 0 }, { input: Buffer.from(svg) }, { input: logo, left: 66, top: 90 }])
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(`public/og/${name}.jpg`)
  console.log('og', name)
}
