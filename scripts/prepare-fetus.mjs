// Fetus particle source, traced from the reference image the client supplied
// (assets-src/reference/fetus-ref.png). The reference itself is never shipped: only a
// greyscale density map, which the site turns into purple dots.
//   out: public/particles/fetus.png  (bright = more / brighter dots)
//
// Method: a hand-traced outline (OUTLINE, in reference pixels) intersected with a luminance
// test that carves out the lit background showing between the hand, face and cord. Inside
// the mask the backlit body's tones are stretched, local contrast is boosted (eye, lips,
// fingers, toes, knee) and the lit rim is brightened so the silhouette reads first.
import sharp from 'sharp'

const SRC = 'assets-src/reference/fetus-ref.png'
const OUTLINE = [
  [440, 300], [480, 268], [540, 258], [600, 272], [650, 305], [680, 350], [695, 410], [690, 470],
  [670, 515], [660, 560], [668, 610], [670, 680], [662, 760], [645, 840], [615, 905], [575, 955],
  [520, 995], [460, 1030], [400, 1050], [345, 1045], [300, 1020], [260, 995], [225, 985], [190, 980],
  [140, 960], [105, 940], [95, 915], [118, 895], [95, 885], [68, 868], [55, 840], [58, 812],
  [80, 798], [120, 800], [150, 795], [180, 765], [215, 745], [260, 740], [300, 760], [330, 780],
  [360, 770], [380, 740], [370, 700], [330, 660], [330, 620], [350, 575], [390, 555], [395, 520],
  [375, 480], [370, 420], [385, 360], [410, 320],
]
const BG_LUM = 175 // brighter than this inside the outline = lit sac showing through
const CROP = { left: 36, top: 250, width: 668, height: 810 }
const OUT_W = 520

// median(5) removes the floating specks in the reference so they don't become stray dots
const { data, info } = await sharp(SRC).removeAlpha().median(5).raw().toBuffer({ resolveWithObject: true })
const W = info.width
const H = info.height
const N = W * H
const inPoly = (x, y) => {
  let c = false
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [xi, yi] = OUTLINE[i]
    const [xj, yj] = OUTLINE[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

const lum = new Float32Array(N)
const mask = Buffer.alloc(N)
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const i = y * W + x
    lum[i] = (0.299 * data[i * 3] + 0.587 * data[i * 3 + 1] + 0.114 * data[i * 3 + 2]) / 255
    mask[i] = inPoly(x, y) && lum[i] * 255 < BG_LUM ? 255 : 0
  }
const raw1 = { raw: { width: W, height: H, channels: 1 } }
// tidy the mask: median removes specks, slight blur feathers the edge
const soft = await sharp(mask, raw1).median(5).blur(1.2).extractChannel(0).raw().toBuffer()
const rimSrc = await sharp(mask, raw1).median(5).blur(4).extractChannel(0).raw().toBuffer()

// tonal stretch within the body
const vals = []
for (let i = 0; i < N; i += 7) if (soft[i] > 200) vals.push(lum[i])
vals.sort((a, b) => a - b)
const lo = vals[Math.floor(vals.length * 0.03)]
const hi = vals[Math.floor(vals.length * 0.985)]

const L8 = Buffer.alloc(N)
for (let i = 0; i < N; i++) L8[i] = Math.round(lum[i] * 255)
const blurL = await sharp(L8, raw1).blur(7).extractChannel(0).raw().toBuffer()

const o = Buffer.alloc(N)
for (let i = 0; i < N; i++) {
  if (!soft[i]) continue
  const t = Math.min(1, Math.max(0, (lum[i] - lo) / (hi - lo)))
  const local = lum[i] - blurL[i] / 255
  const gx = rimSrc[Math.min(N - 1, i + 1)] - rimSrc[Math.max(0, i - 1)]
  const gy = rimSrc[Math.min(N - 1, i + W)] - rimSrc[Math.max(0, i - W)]
  const rim = Math.min(1, Math.hypot(gx, gy) / 70)
  const tone = 0.1 + 0.8 * t ** 0.9 + Math.max(-0.15, local * 3.2) + rim * 0.22
  o[i] = Math.round((soft[i] / 255) * Math.min(1, Math.max(0.04, tone)) * 255)
}

const outH = Math.round((CROP.height / CROP.width) * OUT_W)
await sharp(o, raw1).extract(CROP).resize(OUT_W, outH).png({ compressionLevel: 9 }).toFile('public/particles/fetus.png')
console.log(`fetus particle source written (${OUT_W}×${outH})`)
