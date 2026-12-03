# Medwell Women's Speciality Clinic: website

A single-page React + TypeScript + Vite + Tailwind v4 + Motion site.

```bash
npm install
npm run dev       # local development
npm run build     # production build → dist/
npm run preview   # serve the build
```

## Where things live
- `src/data/clinic.ts`: **all clinic content**. Taken from medwell.co.in. Items marked `PLACEHOLDER` need the clinic's input.
- `public/particles/fetus.png`, `mother.png`: the particle sources. Brightness = dot density; any bright subject on black works.
  - Fetus: traced from the client-supplied reference `assets-src/reference/fetus-ref.png` → `node scripts/prepare-fetus.mjs` (outline + tone mapping; only the greyscale dot-density map ships, never the reference). **Confirm the reference's usage rights before launch**, or replace it with a licensed image and re-trace `OUTLINE`. The earlier illustrated fetus (`assets-src/art/fetus.svg`) renders to `fetus-illustrated.png` via `scripts/prepare-particles.mjs` as a fallback.
  - Mother: a CC0 photograph (`assets-src/photos/mother-ivy.webp`, Candace McDaniel via StockSnap), keyed and toned by `node scripts/prepare-mother-photo.mjs`. To use a different (e.g. licensed) photo, adjust `CUT`/`CROP` in that script, then `SOURCES` and `WOMB` in `src/lib/journey/sources.ts`.
  - `node scripts/preview-particles.mjs <png> <out.png> <count> [gamma] [edge]` previews the dots offline.
- `node scripts/responsive.mjs <url> [shotDir]`: audits 11 viewports (320 px phones to 1920 px desktops, plus phone landscape) for horizontal overflow and off-screen text.
- `scripts/prepare-photos.mjs`: grades the section photos (natural + violet duotone, 1600/800 px WebP) into `public/img/photos`. Credits: `src/data/credits.ts` (shown in the footer).
- Sections with scroll/pointer effects: `ImageBridge` (violet → photo circle reveal), `fx/LiquidReveal` (cursor trail reveals colour), `CurvedGallery` (curved scroll wall), `Specialities` (cursor-following photo list). Smooth scroll is Lenis, set up in `App.tsx` and disabled under reduced motion.
- `src/lib/journey/engine.ts`: the particle engine (WebGL, with a Canvas 2D fallback). Scroll timeline lives in `computeLayout`.
- `src/components/Journey.tsx`: the hero and the scroll story (sticky stage + scene copy).
- `scripts/prepare-logo.mjs`, `scripts/prepare-images.mjs`: regenerate the logo variants and the EXIF-stripped photo.
- `scripts/shoot.mjs`, `scripts/check.mjs`: Playwright screenshot and functional checks (`npm run preview` first).

## Before launch
- Add a verified portrait of Dr. Anusuya V. (`DOCTOR.portrait`).
- Add real social profile URLs (`CLINIC.social`). The current site links them to `#`.
- Confirm the published figures (15+ years, 10k+ patients, 5000+ mothers).
- Testimonials come from the current site. Google reviews may be added only with permission.
