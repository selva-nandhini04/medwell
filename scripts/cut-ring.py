"""Splits the Patient Stories hero picture (assets-src/stories/ring-mother.jpg) into a plate
without the ring of stages, so the page can bring the nine tiles back one by one on scroll.
Writes public/img/stories/plate.webp, full.webp and prints the tile geometry."""
import cv2, numpy as np, subprocess, sys
SRC = 'assets-src/stories/ring-mother.jpg'
CX, CY, R0, R1 = 599, 658, 292, 600          # ring centre and the band the tiles (and glow) fill
SEPS = [-54 + 32 * k for k in range(10)]     # radial seams between the nine tiles, degrees
im = cv2.imread(SRC); h, w = im.shape[:2]
yy, xx = np.mgrid[0:h, 0:w]
ang = np.degrees(np.arctan2(CY - yy, xx - CX)); ang[ang < -90] += 360
rad = np.hypot(xx - CX, yy - CY)
band = (rad > R0) & (rad < R1) & (ang > SEPS[0] - 6) & (ang < SEPS[-1] + 6)
mask = band.astype(np.uint8) * 255
# the plate: the ring unlit. Above the chair the tiles sink into the black backdrop; where they
# cross the chair and her shoulder they only dim (filling them in there smears the fabric).
f = np.where(yy < 760, 0.02, 0.1).astype(np.float32)
f = cv2.GaussianBlur(f, (0, 0), 14)
m = cv2.GaussianBlur(band.astype(np.float32), (0, 0), 5)
k = (1 - m * (1 - f))[..., None]
grey = cv2.cvtColor(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2BGR).astype(np.float32)
desat = im.astype(np.float32) * (1 - m[..., None] * 0.8) + grey * (m[..., None] * 0.8)
plate = np.clip(desat * k, 0, 255)
# over the chair the tiles are frosted away, not just dimmed: blurred, greyed and toned to the
# chair, so no baby shows there until its tile lights
low = (band & (yy >= 700)).astype(np.float32)
lowm = cv2.GaussianBlur(low, (0, 0), 10)[..., None]
fill = cv2.inpaint(im, cv2.dilate(band.astype(np.uint8) * 255, np.ones((15, 15), np.uint8)), 15, cv2.INPAINT_TELEA)
chair = cv2.GaussianBlur(fill.astype(np.float32), (0, 0), 9) * 0.62
plate = plate * (1 - lowm) + chair * lowm

# the photograph's near-black backdrop becomes the hero's own violet-black, so it sits in the
# page with no box (applied to both layers so lit tiles match)
VIOLET = np.array([22, 6, 11], np.float32)  # BGR of #0b0616
def to_violet(img):
    img = img.astype(np.float32)
    L = img.mean(2, keepdims=True)
    w = np.clip((34 - L) / 30, 0, 1)
    return np.clip(img * (1 - w) + VIOLET * w, 0, 255).astype(np.uint8)
plate = to_violet(plate)
im = to_violet(im)
cv2.imwrite('assets-src/stories/plate.png', plate)
for name, img in (('plate-v2', plate), ('full-v2', im)):
    cv2.imwrite(f'assets-src/stories/{name}.png', img)
    subprocess.run(['npx', 'sharp-cli', '-i', f'assets-src/stories/{name}.png', '-o', f'public/img/stories/{name}.webp', '-f', 'webp', '-q', '84'], shell=True)
print('size', w, h)
