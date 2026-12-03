// Turns a photograph of an expectant mother into the particle source for the journey.
//   in : assets-src/photos/mother-ivy.webp  (CC0, Candace McDaniel via StockSnap / Openverse)
//   out: public/particles/mother.png        greyscale subject on black; brightness = dot density
//        public/particles/mother-glow.png   soft purple aura behind her dots
//
// The background (green ivy) is removed with a simple colour key, cleaned with morphology,
// reduced to the connected figure and hole-filled; then the photo's local contrast is kept
// inside the mask so the face, hair, hands and lace hem survive as dot density.
// If you swap in another photo, update CUT / CROP below and SOURCES + WOMB in
// src/lib/journey/sources.ts.
import sharp from 'sharp'

const SRC = 'assets-src/photos/mother-ivy.webp'
// polygon (source px) removing the bamboo poles left of the figure
const CUT = [
  [0, 380], [74, 380], [72, 520], [79, 560], [80, 660], [100, 700], [110, 900], [0, 900],
]
const CROP = { left: 20, top: 50, width: 420, height: 850 }

const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true })
const W = info.width
const H = info.height
const N = W * H

function morph(m, r, dilate) {
  const t = new Uint8Array(N)
  const o = new Uint8Array(N)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let v = dilate ? 0 : 1
      for (let k = -r; k <= r; k++) {
        const s = m[y * W + Math.min(W - 1, Math.max(0, x + k))]
        v = dilate ? v | s : v & s
      }
      t[y * W + x] = v
    }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let v = dilate ? 0 : 1
      for (let k = -r; k <= r; k++) {
        const s = t[Math.min(H - 1, Math.max(0, y + k)) * W + x]
        v = dilate ? v | s : v & s
      }
      o[y * W + x] = v
    }
  return o
}
function flood(m, seeds, val) {
  const lab = new Uint8Array(N)
  const st = []
  for (const s of seeds) if (m[s] === val && !lab[s]) (lab[s] = 1), st.push(s)
  while (st.length) {
    const i = st.pop()
    const x = i % W
    const y = (i / W) | 0
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx
      const yy = y + dy
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue
      const j = yy * W + xx
      if (!lab[j] && m[j] === val) (lab[j] = 1), st.push(j)
    }
  }
  return lab
}
function inPoly(x, y, poly) {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

// 1. key: pale, non-green pixels
const lum = new Float32Array(N)
let m = new Uint8Array(N)
for (let i = 0; i < N; i++) {
  const r = data[i * 3]
  const g = data[i * 3 + 1]
  const b = data[i * 3 + 2]
  lum[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  m[i] = g - Math.max(r, b) < 2 && lum[i] > 0.28 ? 1 : 0
}
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inPoly(x, y, CUT)) m[y * W + x] = 0

// 2. clean: open, close, keep the figure, fill holes
m = morph(morph(m, 2, false), 2, true)
m = morph(morph(m, 7, true), 7, false)
const comp = flood(m, [Math.round(H * 0.55) * W + Math.round(W * 0.38)], 1)
const inv = new Uint8Array(N)
for (let i = 0; i < N; i++) inv[i] = comp[i] ? 0 : 1
const border = []
for (let x = 0; x < W; x++) border.push(x, (H - 1) * W + x)
for (let y = 0; y < H; y++) border.push(y * W, y * W + W - 1)
const outside = flood(inv, border, 1)
const mask = Buffer.alloc(N)
for (let i = 0; i < N; i++) mask[i] = outside[i] ? 0 : 255

const raw1 = { raw: { width: W, height: H, channels: 1 } }
const soft = await sharp(mask, raw1).blur(1.6).extractChannel(0).raw().toBuffer()

// 3. tone inside the mask: luminance + local contrast
const L8 = Buffer.alloc(N)
for (let i = 0; i < N; i++) L8[i] = Math.round(lum[i] * 255)
const blurL = await sharp(L8, raw1).blur(6).extractChannel(0).raw().toBuffer()
// rim: a soft band just inside the silhouette, so the outline reads first
const rimBlur = await sharp(mask, raw1).blur(5).extractChannel(0).raw().toBuffer()
// stretch the tones found inside the figure (the photo is high-key)
const vals = []
for (let i = 0; i < N; i += 5) if (soft[i] > 200) vals.push(lum[i])
vals.sort((p, q) => p - q)
const lo = vals[Math.floor(vals.length * 0.04)]
const hi = vals[Math.floor(vals.length * 0.99)]
const o = Buffer.alloc(N)
for (let i = 0; i < N; i++) {
  if (!soft[i]) continue
  const gx = rimBlur[Math.min(N - 1, i + 1)] - rimBlur[Math.max(0, i - 1)]
  const gy = rimBlur[Math.min(N - 1, i + W)] - rimBlur[Math.max(0, i - W)]
  const rim = Math.min(1, Math.hypot(gx, gy) / 60)
  const t = Math.min(1, Math.max(0, (lum[i] - lo) / (hi - lo)))
  // signed local contrast: eyes, lips, hair strands, fingers and folds become gaps and highlights
  const local = lum[i] - blurL[i] / 255
  const tone = 0.08 + 0.72 * t ** 1.35 + local * 3.4 + rim * 0.3
  o[i] = Math.round((soft[i] / 255) * Math.min(1, Math.max(0.03, tone)) * 255)
}

await sharp(o, raw1).extract(CROP).png({ compressionLevel: 9 }).toFile('public/particles/mother.png')

// 4. aura from the mask
const half = { width: Math.round(CROP.width / 2), height: Math.round(CROP.height / 2) }
const small = await sharp(soft, raw1).extract(CROP).resize(half).extractChannel(0).raw().toBuffer()
const rgba = Buffer.alloc(half.width * half.height * 4)
for (let i = 0; i < half.width * half.height; i++) rgba.set([113, 55, 165, small[i]], i * 4)
await sharp(rgba, { raw: { ...half, channels: 4 } })
  .blur(10)
  .png({ compressionLevel: 9 })
  .toFile('public/particles/mother-glow.png')

console.log(`mother particle source written (${CROP.width}×${CROP.height})`)
