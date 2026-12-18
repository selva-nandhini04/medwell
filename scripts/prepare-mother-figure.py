"""
Builds the mother figure for the journey story: public/particles/mother-figure.webp.

Input: assets-src/reference/mother-profile.png (client reference, not committed; see .gitignore).
The figure is cut from its studio backdrop (OpenCV GrabCut), mapped onto the brand's violet
duotone, given a soft orchid rim light and feathered edges, and her legs fade away at the
bottom. The page shows it with a screen blend at reduced opacity, so she reads as light.

Run: python scripts/prepare-mother-figure.py   (needs numpy + opencv-python)
After changing the crop, update SOURCES.mother and WOMB in src/lib/journey/sources.ts.
"""
import cv2
import numpy as np

SRC = 'assets-src/reference/mother-profile.png'
OUT = 'public/particles/mother-figure.webp'
CROP = (160, 120, 640, 1104)  # x0, y0, x1, y1 in the source photo

img = cv2.imread(SRC)
h, w = img.shape[:2]

# 1. cut out the figure
mask = np.zeros((h, w), np.uint8)
bgd = np.zeros((1, 65), np.float64)
fgd = np.zeros((1, 65), np.float64)
cv2.grabCut(img, mask, (170, 120, 460, h - 121), bgd, fgd, 8, cv2.GC_INIT_WITH_RECT)
m = np.where((mask == 1) | (mask == 3), 255, 0).astype(np.uint8)
n, lab, stats, _ = cv2.connectedComponentsWithStats(m)
m = np.where(lab == 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA]), 255, 0).astype(np.uint8)
holes = cv2.bitwise_not(m)
cv2.floodFill(holes, None, (0, 0), 0)
m = cv2.bitwise_or(m, holes)
m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))

# 2. violet duotone from luminance, with a little extra contrast
lum = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
lum = np.clip((lum - 0.12) / 0.8, 0, 1) ** 1.15
stops = np.array([  # RGB, dark → light
    [16, 9, 27],     # ink
    [58, 26, 92],    # plum
    [123, 63, 200],  # violet
    [198, 160, 242],  # glow
    [246, 236, 255],  # near-white lavender
], np.float32)
pos = lum * (len(stops) - 1)
i0 = np.clip(np.floor(pos).astype(int), 0, len(stops) - 2)
t = (pos - i0)[..., None]
rgb = stops[i0] * (1 - t) + stops[i0 + 1] * t

# 3. alpha: feathered figure, legs fading out at the bottom
alpha = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 1.6)
y = np.arange(h, dtype=np.float32)[:, None]
fade = np.clip((h - 40 - y) / (h * 0.2), 0, 1) ** 1.4  # lower ~20% fades away
alpha *= fade

# 4. orchid rim light hugging the silhouette
inner = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 9)
rim = np.clip((m.astype(np.float32) / 255) - inner, 0, 1)[..., None] * fade[..., None]
rgb = np.clip(rgb + rim * np.array([214, 92, 246], np.float32) * 1.6, 0, 255)
halo = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 22) * 0.35 * fade
glow_rgb = np.array([150, 80, 230], np.float32)
a_total = alpha + halo * (1 - alpha)
rgb = (rgb * alpha[..., None] + glow_rgb * (halo * (1 - alpha))[..., None]) / np.maximum(a_total, 1e-4)[..., None]

x0, y0, x1, y1 = CROP
out = np.dstack([rgb[..., ::-1], a_total * 255]).astype(np.uint8)[y0:y1, x0:x1]  # BGRA
cv2.imwrite(OUT, out, [cv2.IMWRITE_WEBP_QUALITY, 90])
print(OUT, out.shape[1], 'x', out.shape[0])

# 5. the bump alone: laid over the fetus on the page, so skin and fabric wash across the baby
#    and it reads as inside her. A soft ellipse over the belly, cut to her silhouette.
BELLY = (x0 + 140, y0 + 632, 128, 122)  # centre x, centre y, radius x, radius y (source px)
bx, by, rx, ry = BELLY
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
d = np.sqrt(((xx - bx) / rx) ** 2 + ((yy - by) / ry) ** 2)
ell = np.clip((1.12 - d) / 0.42, 0, 1) ** 1.5  # full inside ~0.7 of the radius, gone by 1.12
belly_a = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 2.5) * ell
belly_rgb = stops[i0] * (1 - t) + stops[i0 + 1] * t  # plain duotone, no rim light
belly = np.dstack([belly_rgb[..., ::-1], belly_a * 255]).astype(np.uint8)[y0:y1, x0:x1]
BELLY_OUT = 'public/particles/mother-belly.webp'
cv2.imwrite(BELLY_OUT, belly, [cv2.IMWRITE_WEBP_QUALITY, 90])
print(BELLY_OUT)
