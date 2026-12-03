// Renders the particle source artwork to PNGs the site samples at runtime.
//   public/particles/fetus.png, mother.png : greyscale on black; brightness = particle density
//   public/particles/mother-glow.png       : soft purple aura shown behind the mother's particles
// To use different artwork (e.g. a licensed 3D render), replace the PNGs: any bright subject
// on a black background works. Keep the aspect ratios, or update SOURCES in src/lib/journey/sources.ts.
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'

mkdirSync('public/particles', { recursive: true })

// The mother now comes from a photograph: see scripts/prepare-mother-photo.mjs.
// assets-src/art/mother.svg is kept as an illustrated fallback.
for (const [name, width] of [['fetus', 520]]) {
  await sharp(`assets-src/art/${name}.svg`, { density: 72 * 1.2 })
    .resize({ width })
    .flatten({ background: '#000' })
    .greyscale()
    .png({ compressionLevel: 9 })
    .toFile(`public/particles/${name}-illustrated.png`)
}

console.log('particle sources written')
