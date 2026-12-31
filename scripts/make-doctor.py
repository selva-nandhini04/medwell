"""Booking photo: the doctor cut out, black and white, on a watercolour wash, fading in from the left.
Run from the repo root with rembg installed: python scripts/make-doctor.py"""
import importlib.util, sys, numpy as np
from PIL import Image
sys.argv = ['x']
src = open('scripts/make-stages.py', encoding='utf8').read().split('W, H = 1000, 1150')[0]
ns = {}; exec(src, ns)
im = Image.open('assets-src/photos/doctor-scrubs.png').convert('RGB')
cut = ns['remove'](im, session=ns['new_session']('u2net_human_seg'))
p = ns['bw'](cut)
W, H = 1000, 1250
bg = ns['watercolour'](W, H, seed=41)
s = H * 0.96 / p.height
p = p.resize((int(p.width * s), int(p.height * s)), Image.LANCZOS)
bg.alpha_composite(p, (W - p.width + 40, H - p.height))
a = np.asarray(bg).astype(float)
x0 = W - p.width + 40
x = (np.arange(W) - x0) / p.width
left = np.clip(x / 0.45, 0, 1) ** 1.6           # fades in from the left
y = np.arange(H) / H
bottom = np.clip((1 - y) / 0.12, 0, 1)[:, None]           # and melts at the foot
a[..., 3] *= left[None, :] * bottom
Image.fromarray(a.astype(np.uint8), 'RGBA').save('public/img/cutouts/doctor-booking.webp', quality=88)
print('ok', p.size)
