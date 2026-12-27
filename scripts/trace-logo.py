"""Trace the Medwell logo (public/img/medwell-logo-original.png) into a crisp SVG.

The raster logo is ~1200 px wide, too small to set edge to edge on large screens. This
upsamples it, thresholds the purple mark/wordmark and the grey strapline separately, and
writes their outlines as SVG paths (holes kept with even-odd fill).
Output: public/img/medwell-logo.svg
"""
import cv2
import numpy as np

SRC = 'public/img/medwell-logo-original.png'
OUT = 'public/img/medwell-logo.svg'
UP = 4
SMOOTH = 3.0  # source px of smoothing along each outline

img = cv2.imread(SRC).astype(np.float32)
b, g, r = img[..., 0], img[..., 1], img[..., 2]
# purple: blue and red well above green; grey: dark-ish and unsaturated
purple = np.clip(((b + r) / 2 - g) * 2.2, 0, 255)
dark = 255 - (r + g + b) / 3
grey = np.clip(dark * 1.6 - purple * 1.2, 0, 255)

def trace(mask):
    # normalise so full ink = 255: the threshold then sits at the true 50% edge
    mask = np.clip(mask / np.percentile(mask[mask > 20], 90) * 255, 0, 255)
    m = cv2.resize(mask, None, fx=UP, fy=UP, interpolation=cv2.INTER_CUBIC)
    m = cv2.GaussianBlur(m, (0, 0), UP * 1.4)
    _, th = cv2.threshold(np.clip(m, 0, 255).astype(np.uint8), 127, 255, cv2.THRESH_BINARY)
    cnts, _ = cv2.findContours(th, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    parts = []
    for c in cnts:
        if cv2.contourArea(c) < (3 * UP) ** 2:
            continue
        # the source is itself a low-resolution logo, so its edges are stepped: smooth each
        # outline with a circular moving average before simplifying it
        pts = c.reshape(-1, 2).astype(np.float32)
        k = int(UP * SMOOTH) | 1
        if len(pts) > k * 3:
            pad = k // 2
            ext = np.concatenate([pts[-pad:], pts, pts[:pad]])
            ker = np.ones(k) / k
            pts = np.stack([np.convolve(ext[:, 0], ker, 'valid'), np.convolve(ext[:, 1], ker, 'valid')], 1)
        c = cv2.approxPolyDP(pts.astype(np.float32).reshape(-1, 1, 2), 0.6, True)
        pts = (c.reshape(-1, 2) / UP)
        parts.append('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z')
    return ''.join(parts), th

pp, thp = trace(purple)
gp, thg = trace(grey)
ys, xs = np.where((thp > 0) | (thg > 0))
x0, y0, x1, y1 = xs.min() / UP, ys.min() / UP, xs.max() / UP, ys.max() / UP
pad = 2
vb = f'{x0 - pad:.0f} {y0 - pad:.0f} {x1 - x0 + 2 * pad:.0f} {y1 - y0 + 2 * pad:.0f}'
svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="Medwell Women\'s Speciality Clinic">'
    f'<path fill="#663a95" fill-rule="evenodd" d="{pp}"/>'
    f'<path fill="#6b6b6b" fill-rule="evenodd" d="{gp}"/></svg>'
)
open(OUT, 'w').write(svg)
print(OUT, vb, len(svg) // 1024, 'KB')
