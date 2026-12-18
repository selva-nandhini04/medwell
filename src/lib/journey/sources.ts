/**
 * Particle source images. Each is a bright subject on black; brightness = particle density.
 * Artwork lives in assets-src/art/*.svg and is rendered by scripts/prepare-particles.mjs.
 */
export const SOURCES = {
  fetus: { src: '/particles/fetus.png', width: 520, height: 631 },
  // the mother is a soft violet figure (scripts/prepare-mother-figure.py), not particles
  mother: { src: '/particles/mother-figure.webp', width: 480, height: 984 },
  // her bump alone (same box), drawn over the fetus
  motherBelly: '/particles/mother-belly.webp',
}

/** Where the baby settles: inside the mother's belly, in her figure's pixel space. */
export const WOMB = { x: 150, y: 615, r: 74 }

export interface SourceImage {
  data: Uint8ClampedArray
  width: number
  height: number
}

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

async function toPixels(src: string, width: number, height: number): Promise<SourceImage> {
  const img = await load(src)
  const cv = document.createElement('canvas')
  cv.width = width
  cv.height = height
  const ctx = cv.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, width, height)
  return { data: ctx.getImageData(0, 0, width, height).data, width, height }
}

export async function loadSources() {
  const [fetus, mother] = await Promise.all([
    toPixels(SOURCES.fetus.src, SOURCES.fetus.width, SOURCES.fetus.height),
    toPixels(SOURCES.mother.src, SOURCES.mother.width, SOURCES.mother.height),
  ])
  return { fetus, mother }
}
