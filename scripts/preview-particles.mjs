// Renders the particle version of a source image, exactly as the site's sampler sees it.
// usage: node scripts/preview-particles.mjs <source.svg|png> <out.png> <count> [gamma] [edge]
import sharp from 'sharp'

const [, , src, out, countArg = '5000', gammaArg = '1.5', edgeArg = '0.9'] = process.argv
const COUNT = +countArg
const GAMMA = +gammaArg
const EDGE = +edgeArg
const W = 420

const { data, info } = await sharp(src, { density: 96 })
  .resize({ width: W })
  .flatten({ background: '#000' })
  .greyscale()
  .raw()
  .toBuffer({ resolveWithObject: true })
const w = info.width
const h = info.height
const L = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : data[y * w + x] / 255)

// deterministic RNG
let a = 7
const rnd = () => {
  a = (a + 0x6d2b79f5) >>> 0
  let t = a
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const pts = []
let guard = 0
while (pts.length < COUNT && guard++ < COUNT * 300) {
  const fx = rnd() * w
  const fy = rnd() * h
  const x = fx | 0
  const y = fy | 0
  const l = L(x, y)
  if (l < 0.03) continue
  const gx = L(x + 1, y) - L(x - 1, y)
  const gy = L(x, y + 1) - L(x, y - 1)
  const g = Math.min(1, Math.hypot(gx, gy) * 4)
  const p = Math.pow(l, GAMMA) * (1 - EDGE * 0.5) + g * EDGE * 0.5
  if (rnd() > p) continue
  pts.push([fx, fy, l, g])
}

const S = 2
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * S}" height="${h * S}">
<rect width="100%" height="100%" fill="#10091B"/>
${pts
  .map(([x, y, l, g]) => {
    const t = Math.min(1, l * 0.8 + g * 0.6)
    const r = (0.55 + l * 0.75) * S
    const c = `rgb(${(113 + 110 * t) | 0},${(55 + 150 * t) | 0},${(165 + 85 * t) | 0})`
    return `<circle cx="${(x * S).toFixed(1)}" cy="${(y * S).toFixed(1)}" r="${r.toFixed(2)}" fill="${c}" fill-opacity="${(0.35 + 0.6 * t).toFixed(2)}"/>`
  })
  .join('')}
</svg>`
await sharp(Buffer.from(svg)).png().toFile(out)
console.log(`${pts.length} particles → ${out}`)
